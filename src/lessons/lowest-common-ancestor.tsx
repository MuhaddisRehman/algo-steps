import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { GraphEdge, GraphNode } from "../components/iso/node-graph";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";
import { TREE_GAP, heapPosition } from "../components/iso/layout";

type Input = { size: number; questions: [string, string][] };

type Phase = "ask" | "ancestors" | "answer" | "walk";

type Frame = {
    question: number;
    pair: [number, number];
    phase: Phase;
    /** Each node's path up to the root, itself included. */
    paths: [number[], number[]];
    answer: number | null;
    /** Nodes the recursive search has entered, in order. */
    visited: number[];
};

const WIDTH = 8;
const SIZE = 1.1;

const nameOf = (index: number) => String.fromCharCode(65 + index);
const indexOf = (name: string) => name.charCodeAt(0) - 65;
const depthOf = (index: number) => Math.floor(Math.log2(index + 1));

function pathToRoot(index: number): number[] {
    const path = [index];
    while (path[path.length - 1] > 0) path.push(Math.floor((path[path.length - 1] - 1) / 2));
    return path;
}

/** The usual recursive search: a subtree reports p or q if it holds one, or the meeting node. */
function findLowestCommonAncestor(size: number, p: number, q: number, visited: number[]) {
    const search = (node: number): number | null => {
        if (node >= size) return null;
        visited.push(node);
        if (node === p || node === q) return node;
        const left = search(2 * node + 1);
        const right = search(2 * node + 2);
        if (left !== null && right !== null) return node;
        return left ?? right;
    };
    return search(0);
}

function makeFrames({ size, questions }: Input): Frame[] {
    const frames: Frame[] = [];
    questions.forEach(([first, second], question) => {
        const pair: [number, number] = [indexOf(first), indexOf(second)];
        const paths: [number[], number[]] = [pathToRoot(pair[0]), pathToRoot(pair[1])];
        const visited: number[] = [];
        const answer = findLowestCommonAncestor(size, pair[0], pair[1], visited);
        const base = { question, pair, paths, visited: [] };
        frames.push({ ...base, phase: "ask", answer: null });
        frames.push({ ...base, phase: "ancestors", answer: null });
        frames.push({ ...base, phase: "answer", answer });
    });
    // replay the recursive search for the first question, one node at a time
    const pair: [number, number] = [indexOf(questions[0][0]), indexOf(questions[0][1])];
    const visited: number[] = [];
    const answer = findLowestCommonAncestor(size, pair[0], pair[1], visited);
    visited.forEach((_, index) => {
        const isLast = index === visited.length - 1;
        frames.push({
            question: 0,
            pair,
            phase: "walk",
            paths: [[], []],
            answer: isLast ? answer : null,
            visited: visited.slice(0, index + 1),
        });
    });
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const indexes = Array.from({ length: input.size }, (_, index) => index);
    const onPath = (index: number) =>
        frame.paths[0].includes(index) || frame.paths[1].includes(index);
    const nodes: GraphNode[] = indexes.map(index => {
        let tone: BlockTone = "plain";
        if (frame.phase === "walk" && frame.visited.includes(index)) tone = "tint";
        if (frame.phase === "ancestors" && onPath(index)) tone = "tint";
        if (frame.pair.includes(index)) tone = "hot";
        if (index === frame.answer) tone = "good";
        return {
            id: index,
            at: heapPosition(index, WIDTH, SIZE),
            label: nameOf(index),
            tone,
            z: index === frame.answer ? 0.4 : 0,
        };
    });
    const edges: GraphEdge[] = indexes
        .filter(index => index > 0)
        .map(index => {
            const parent = Math.floor((index - 1) / 2);
            const isUp =
                frame.phase !== "ask" && frame.phase !== "walk" && onPath(index) && onPath(parent);
            const isWalked = frame.phase === "walk" && frame.visited.includes(index);
            return { from: parent, to: index, isActive: isUp || isWalked };
        });
    const [first, second] = frame.pair.map(nameOf);
    let message = `where do ${first} and ${second} meet?`;
    if (frame.phase === "ancestors")
        message = `${first}: ${frame.paths[0].map(nameOf).join(" → ")}`;
    if (frame.answer !== null) message = `lowest common ancestor: ${nameOf(frame.answer)}`;
    else if (frame.phase === "walk")
        message = `search enters ${nameOf(frame.visited[frame.visited.length - 1])}`;
    const anchor = heapPosition(frame.answer ?? 0, WIDTH, SIZE);
    return (
        <Stage label="Lowest common ancestor" caption={`${first} and ${second}`}>
            {Array.from({ length: depthOf(input.size - 1) + 1 }, (_, depth) => (
                <FloorText
                    key={`depth-${depth}`}
                    at={[-1.4, depth * TREE_GAP.y + SIZE / 2, 0]}
                    text={`depth ${depth}`}
                    size={12}
                />
            ))}
            <NodeGraph nodes={nodes} edges={edges} size={SIZE} />
            <Tag
                at={[anchor[0] + SIZE, anchor[1] + SIZE / 2, 0.8]}
                text={message}
                offset={[110, -60]}
                isAccent={frame.phase !== "ask"}
            />
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const [first, second] = frame.pair.map(nameOf);
    return (
        <SidePanel
            title="The question"
            badge={`${first} and ${second}`}
            isHighlighted={panel === "question"}
        >
            <StatRow
                label={`${first} up to the root`}
                value={pathToRoot(frame.pair[0]).map(nameOf).join(" → ")}
            />
            <StatRow
                label={`${second} up to the root`}
                value={pathToRoot(frame.pair[1]).map(nameOf).join(" → ")}
            />
            <StatRow
                label="Lowest shared"
                value={frame.answer === null ? "?" : nameOf(frame.answer)}
                isActive={frame.answer !== null}
            />
            {frame.phase === "walk" ? (
                <StatRow
                    label="Nodes entered"
                    hint={`of ${input.size}`}
                    value={frame.visited.length}
                    tickOn={frame.visited.length}
                />
            ) : null}
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    ask: [1],
    ancestors: [1],
    answer: [6, 7],
    walk: [2, 3, 4, 5],
};

const DEFAULT_INPUT: Input = {
    size: 7,
    questions: [
        ["D", "G"],
        ["D", "E"],
        ["B", "E"],
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "lowest-common-ancestor");

export const lowestCommonAncestor: Lesson<Input, Frame> = {
    id: "lowest-common-ancestor",
    pseudocode: [
        "lca(node, p, q):",
        "    if node is nothing: return nothing",
        "    if node is p or node is q: return node",
        "    left = lca(node.left, p, q)",
        "    right = lca(node.right, p, q)",
        "    if left and right: return node",
        "    return left or right",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Where two paths join",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.question === 0 && frame.phase === "ask"),
            body: (
                <p>
                    Take two nodes, D and G. Walk up from each towards the root. Where do the two
                    walks first meet? That node is their <strong>lowest common ancestor</strong>.
                </p>
            ),
        },
        {
            title: "Ancestors",
            short: "Ancestors",
            kind: "concept",
            frame: at(frame => frame.question === 0 && frame.phase === "ancestors"),
            panel: "question",
            body: (
                <p>
                    A node's <strong>ancestors</strong> are the nodes on its way up: D, B, A for D
                    and G, C, A for G. A node counts as its own ancestor here.
                </p>
            ),
        },
        {
            title: "The first one they share",
            short: "Answer",
            kind: "result",
            badge: "Answer",
            frame: at(frame => frame.question === 0 && frame.phase === "answer"),
            body: (
                <p>
                    The only node on both lists is A, the root. D sits in A's left subtree and G in
                    its right, so A is where they split.
                </p>
            ),
        },
        {
            title: "Lower down",
            short: "D and E",
            kind: "result",
            badge: "Answer",
            frame: at(frame => frame.question === 1 && frame.phase === "answer"),
            body: (
                <p>
                    For D and E, the lists D, B, A and E, B, A share B and A. The <em>lowest</em>{" "}
                    shared one is B, their parent.
                </p>
            ),
        },
        {
            title: "One above the other",
            short: "B and E",
            kind: "warning",
            badge: "Edge case",
            frame: at(frame => frame.question === 2 && frame.phase === "answer"),
            panel: "question",
            body: (
                <p>
                    B is an ancestor of E itself. Since a node counts as its own ancestor, the
                    answer is B. Code that forgets this case returns A.
                </p>
            ),
        },
        {
            title: "One walk of the tree",
            short: "Cost",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Without parent links, search from the root. Each call reports whether its
                    subtree holds D or G. The first node that hears “yes” from both sides is the
                    answer: A again. A call returns as soon as it reaches D or G.
                </p>
            ),
            note: {
                label: "COST",
                text: "Each node is entered at most once: O(n) time, O(height) for the recursion.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
