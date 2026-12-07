import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { FloorPoint } from "../components/iso/layout";
import type { GraphEdge, GraphNode } from "../components/iso/node-graph";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { treeLayout } from "../components/iso/layout";
import { NodeGraph } from "../components/iso/node-graph";

type Input = { words: string[]; searches: string[]; prefix: string };

type Phase =
    "start" | "walk" | "create" | "mark" | "search" | "found" | "not-word" | "missing" | "collect";

type Frame = {
    /** Each node is named by the letters on the path to it; the root is "". */
    nodes: string[];
    /** Nodes where a stored word ends. */
    ends: string[];
    phase: Phase;
    /** The word being inserted or searched for. */
    word: string | null;
    current: string | null;
    results: string[];
};

const SIZE = 1.1;

function childrenOf(node: string, nodes: string[]): string[] {
    return nodes.filter(other => other.length === node.length + 1 && other.startsWith(node));
}

function makeFrames({ words, searches, prefix }: Input): Frame[] {
    const nodes: string[] = [""];
    const ends: string[] = [];
    const frames: Frame[] = [];
    const add = (
        phase: Phase,
        word: string | null,
        current: string | null,
        results: string[] = []
    ) => frames.push({ nodes: [...nodes], ends: [...ends], phase, word, current, results });

    add("start", null, "");
    for (const word of words) {
        for (let length = 1; length <= word.length; length += 1) {
            const node = word.slice(0, length);
            const isNew = !nodes.includes(node);
            if (isNew) nodes.push(node);
            add(isNew ? "create" : "walk", word, node);
        }
        ends.push(word);
        add("mark", word, word);
    }
    for (const word of searches) {
        let reached = "";
        for (let length = 1; length <= word.length; length += 1) {
            const node = word.slice(0, length);
            if (!nodes.includes(node)) break;
            reached = node;
            add("search", word, node);
        }
        if (reached !== word) add("missing", word, reached);
        else add(ends.includes(word) ? "found" : "not-word", word, word);
    }
    // everything stored below the prefix's node
    const results: string[] = [];
    const collect = (node: string) => {
        if (ends.includes(node)) results.push(node);
        childrenOf(node, nodes).forEach(collect);
    };
    if (nodes.includes(prefix)) collect(prefix);
    add("collect", prefix, prefix, results);
    return frames;
}

function statusText(frame: Frame): string {
    const word = frame.word ?? "";
    const letter = (frame.current ?? "").slice(-1).toUpperCase();
    switch (frame.phase) {
        case "create":
            return `new node ${letter}`;
        case "walk":
            return `${letter} is already there: follow it`;
        case "mark":
            return `mark the end of "${word}"`;
        case "search":
            return `follow ${letter}`;
        case "found":
            return `"${word}" ends here: found`;
        case "not-word":
            return `path exists, but no word ends here`;
        case "missing":
            return `no next letter: "${word}" is not stored`;
        case "collect":
            return `starts with "${word}": ${frame.results.join(", ")}`;
        default:
            return "an empty trie: just the root";
    }
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const positions = treeLayout("", node => childrenOf(node as string, frame.nodes));
    const isUnder = (node: string) =>
        frame.phase === "collect" && node.startsWith(frame.word ?? "") && node !== frame.word;
    const isOnPath = (node: string) =>
        frame.current !== null && node.length > 0 && frame.current.startsWith(node);
    const nodes: GraphNode[] = frame.nodes.map(node => {
        let tone: BlockTone = "plain";
        if (isOnPath(node) || isUnder(node)) tone = "tint";
        if (frame.phase === "collect" && frame.results.includes(node)) tone = "good";
        if (node === frame.current && node.length > 0) {
            if (frame.phase === "found" || frame.phase === "mark") tone = "good";
            else if (frame.phase !== "collect") tone = "hot";
        }
        if (node === frame.current && frame.phase === "not-word") tone = "dark";
        return {
            id: node,
            at: positions.get(node) as FloorPoint,
            label: node === "" ? "·" : node.slice(-1).toUpperCase(),
            tone,
            h: frame.ends.includes(node) ? 1.1 : 0.6,
        };
    });
    const edges: GraphEdge[] = frame.nodes
        .filter(node => node.length > 0)
        .map(node => ({ from: node.slice(0, -1), to: node, isActive: isOnPath(node) }));
    const anchor = positions.get(frame.current ?? "") ?? [0, 0];
    return (
        <Stage label="A trie of words" caption="taller blocks end a word">
            <NodeGraph nodes={nodes} edges={edges} size={SIZE} />
            <Tag
                at={[anchor[0] + SIZE, anchor[1] + SIZE / 2, 0.8]}
                text={statusText(frame)}
                offset={[100, -60]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const letters = frame.ends.reduce((sum, word) => sum + word.length, 0);
    return (
        <SidePanel
            title="What is stored"
            badge={`${frame.ends.length} words`}
            isHighlighted={panel === "stored"}
        >
            <CellRow
                label="Words"
                cells={frame.ends.map(word => ({
                    key: word,
                    label: word,
                    state: word === frame.word || frame.results.includes(word) ? "good" : "live",
                }))}
                emptyLabel="none yet"
            />
            <StatRow
                label="Letter nodes"
                hint={`for ${letters} letters`}
                value={frame.nodes.length - 1}
            />
            <StatRow
                label="Steps per lookup"
                hint="one per letter"
                value={frame.word?.length ?? 0}
                isActive
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    walk: [2, 3],
    create: [2, 3, 4],
    mark: [5],
    search: [6, 7],
    missing: [8],
    found: [9],
    "not-word": [9],
    collect: [10],
};

const DEFAULT_INPUT: Input = {
    words: ["cat", "car", "dog", "do"],
    searches: ["car", "ca"],
    prefix: "ca",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "tries");

export const tries: Lesson<Input, Frame> = {
    id: "tries",
    pseudocode: [
        "insert(word): node = root",
        "    for letter in word:",
        "        if node has no child for letter:",
        "            add one; node = that child",
        "    mark node as the end of a word",
        "search(word): node = root",
        "    for letter in word: follow the child for letter",
        "        if there is none: return false",
        "    return node is marked as an end",
        "starts_with(prefix): every marked node below the prefix",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "One letter per node",
            short: "cat",
            kind: "concept",
            frame: at(frame => frame.phase === "mark" && frame.word === "cat"),
            panel: "stored",
            body: (
                <p>
                    A <strong>trie</strong> stores words as paths. Each edge adds one letter: the
                    root, then C, A, T spells cat. The last node is marked to say a word ends there.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A phone book's thumb tabs: pick the first letter, then the next, and so on.",
                tone: "idea",
            },
        },
        {
            title: "Shared beginnings",
            short: "car",
            kind: "step",
            badge: "Insert",
            frame: at(frame => frame.phase === "mark" && frame.word === "car"),
            body: (
                <p>
                    car starts like cat, so it follows C and A that are already there and only adds
                    R. Words with the same start share those nodes.
                </p>
            ),
        },
        {
            title: "A word inside a word",
            short: "do",
            kind: "step",
            badge: "Insert",
            frame: at(frame => frame.phase === "mark" && frame.word === "do"),
            body: (
                <p>
                    dog adds a new branch: D, O, G. Then do needs no new nodes at all; its O is just
                    marked as an end too. A node can end a word and still have children.
                </p>
            ),
        },
        {
            title: "Look a word up",
            short: "Search",
            kind: "step",
            badge: "Search",
            frame: at(frame => frame.phase === "found"),
            body: (
                <p>
                    To find car, follow C, then A, then R. The last node is marked, so car is
                    stored. The other words were never looked at.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(length of the word), however many words the trie holds.",
                tone: "scale",
            },
        },
        {
            title: "A path is not a word",
            short: "ca?",
            kind: "step",
            badge: "Search",
            frame: at(frame => frame.phase === "not-word"),
            body: (
                <p>
                    Searching for ca reaches A without trouble, but A is not marked. The letters are
                    there only because longer words pass through, so ca is not stored.
                </p>
            ),
        },
        {
            title: "Everything that starts with…",
            short: "Prefix",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "stored",
            body: (
                <p>
                    Walk to the node for ca, then collect every marked node beneath it: cat and car.
                    A hash table cannot answer this without checking every key.
                </p>
            ),
            note: {
                label: "WHERE YOU MEET THEM",
                text: "Autocomplete, spell checkers, and routers matching address prefixes.",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
