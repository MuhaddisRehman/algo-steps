import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { FloorPoint } from "../components/iso/layout";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";
import { TREE_GAP, treeLayout } from "../components/iso/layout";

type Input = { counts: Record<string, number>; message: string };

type Phase = "start" | "merge" | "codes" | "decode";

type TreeNode = { id: string; weight: number; letter?: string; left?: string; right?: string };

type Frame = {
    phase: Phase;
    nodes: Record<string, TreeNode>;
    /** Roots of the forest, rarest first. */
    roots: string[];
    /** The node just made by joining two trees. */
    joined: string | null;
    codes: Record<string, string>;
};

const byWeight = (nodes: Record<string, TreeNode>) => (a: string, b: string) =>
    nodes[a].weight - nodes[b].weight || a.localeCompare(b);

function makeFrames({ counts }: Input): Frame[] {
    const nodes: Record<string, TreeNode> = {};
    for (const [letter, weight] of Object.entries(counts))
        nodes[letter] = { id: letter, weight, letter };
    let roots = Object.keys(nodes).sort(byWeight(nodes));
    const codes: Record<string, string> = {};
    const frames: Frame[] = [];
    const add = (phase: Phase, joined: string | null = null) =>
        frames.push({ phase, nodes: { ...nodes }, roots: [...roots], joined, codes: { ...codes } });

    add("start");
    while (roots.length > 1) {
        const [left, right, ...rest] = roots;
        const weight = nodes[left].weight + nodes[right].weight;
        const id = `join-${weight}-${rest.length}`;
        nodes[id] = { id, weight, left, right };
        roots = [...rest, id].sort(byWeight(nodes));
        add("merge", id);
    }
    const label = (id: string, code: string) => {
        const node = nodes[id];
        if (node.letter) codes[node.letter] = code || "0";
        if (node.left) label(node.left, `${code}0`);
        if (node.right) label(node.right, `${code}1`);
    };
    label(roots[0], "");
    add("codes");
    add("decode");
    return frames;
}

function forestLayout(frame: Frame): Map<string, FloorPoint> {
    const children = (id: string | number) => {
        const node = frame.nodes[String(id)];
        return [node.left, node.right].filter((child): child is string => Boolean(child));
    };
    const positions = new Map<string, FloorPoint>();
    let offset = 0;
    for (const root of frame.roots) {
        let widest = 0;
        for (const [id, [x, y]] of treeLayout(root, children)) {
            positions.set(String(id), [x + offset, y]);
            widest = Math.max(widest, x);
        }
        offset += widest + TREE_GAP.x;
    }
    return positions;
}

function encode(message: string, codes: Record<string, string>): string[] {
    return [...message].map(letter => codes[letter] ?? "");
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const positions = forestLayout(frame);
    const hasCodes = frame.phase === "codes" || frame.phase === "decode";
    const joined = frame.joined ? frame.nodes[frame.joined] : null;
    const placed = [...positions.keys()];
    const nodes = placed.map(id => {
        const node = frame.nodes[id];
        let tone: BlockTone = node.letter ? "plain" : "tint";
        if (joined && (id === joined.left || id === joined.right)) tone = "dark";
        if (id === frame.joined) tone = "hot";
        if (hasCodes && node.letter) tone = "good";
        return {
            id,
            at: positions.get(id) as FloorPoint,
            label: node.letter ?? node.weight,
            tone,
        };
    });
    const edges = placed.flatMap(id => {
        const node = frame.nodes[id];
        return [node.left, node.right]
            .filter((child): child is string => Boolean(child))
            .map((child, side) => ({
                from: id,
                to: child,
                label: hasCodes ? String(side) : undefined,
                isActive: id === frame.joined,
            }));
    });
    const root = positions.get(frame.roots[0]) as FloorPoint;
    let message = "";
    if (joined && joined.left && joined.right) {
        const parts = [frame.nodes[joined.left].weight, frame.nodes[joined.right].weight];
        message = `${parts.join(" + ")} = ${joined.weight}`;
    }
    if (frame.phase === "codes") message = "left = 0, right = 1";
    if (frame.phase === "decode")
        message = `${encode(input.message, frame.codes).join("")} → ${input.message}`;
    const anchor = joined ? (positions.get(joined.id) as FloorPoint) : root;

    return (
        <Stage label="Building a Huffman tree from letter counts" caption="rarest two join first">
            <NodeGraph nodes={nodes} edges={edges} />
            {placed
                .filter(id => frame.nodes[id].letter)
                .map(id => {
                    const [x, y] = positions.get(id) as FloorPoint;
                    const node = frame.nodes[id];
                    const text = hasCodes
                        ? `${node.weight}× · ${frame.codes[node.letter ?? ""]}`
                        : `${node.weight}×`;
                    return (
                        <FloorText
                            key={id}
                            at={[x + 0.55, y + 1.1 + 0.45, 0]}
                            text={text}
                            size={12}
                            isAccent={hasCodes}
                        />
                    );
                })}
            {message ? (
                <Tag
                    at={[anchor[0] + 0.55, anchor[1] + 0.55, 0.6]}
                    text={message}
                    offset={[90, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const letters = Object.keys(input.counts).sort((a, b) => input.counts[b] - input.counts[a]);
    const total = Object.values(input.counts).reduce((sum, count) => sum + count, 0);
    const bits = letters.reduce(
        (sum, letter) => sum + input.counts[letter] * (frame.codes[letter]?.length ?? 0),
        0
    );
    return (
        <SidePanel
            title="The codes"
            badge={
                frame.phase === "start" || frame.phase === "merge"
                    ? `${frame.roots.length} trees`
                    : `${bits} bits`
            }
            isHighlighted={panel === "codes"}
        >
            {letters.map(letter => (
                <StatRow
                    key={letter}
                    label={letter}
                    hint={`appears ${input.counts[letter]}×`}
                    value={frame.codes[letter] ?? "?"}
                />
            ))}
            {frame.phase === "decode" ? (
                <StatRow
                    label={`"${input.message}"`}
                    hint="encoded"
                    value={encode(input.message, frame.codes).join(" ")}
                    isActive
                />
            ) : (
                <p className="muted">
                    Fixed 2-bit codes would need {total * 2} bits for all {total} letters.
                </p>
            )}
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    merge: [2, 3, 4],
    codes: [5, 6],
    decode: [6],
};

const DEFAULT_INPUT: Input = { counts: { A: 8, B: 3, C: 1, D: 1 }, message: "BAD" };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "huffman-coding");
const isMerge = (frame: Frame, weight: number) =>
    frame.phase === "merge" && frame.joined !== null && frame.nodes[frame.joined].weight === weight;

export const huffmanCoding: Lesson<Input, Frame> = {
    id: "huffman-coding",
    pseudocode: [
        "make a one-node tree per letter, weighted by count",
        "while more than one tree is left:",
        "    take the two lightest trees",
        "    join them under a new node (weights add)",
        "label each left branch 0, each right branch 1",
        "a letter's code = the labels on its path",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Short codes for common letters",
            short: "Problem",
            kind: "problem",
            frame: 0,
            panel: "codes",
            body: (
                <p>
                    A text uses A 8 times, B 3 times, and C and D once each. Giving every letter 2
                    bits costs 26 bits. If common letters get shorter codes, the text shrinks. Which
                    codes are best?
                </p>
            ),
        },
        {
            title: "Join the two rarest",
            short: "Join C, D",
            kind: "step",
            frame: at(frame => isMerge(frame, 2)),
            body: (
                <p>
                    Start with one small tree per letter. Take the two rarest, C and D, and hang
                    them under a new node weighing 1 + 1 = 2. They will end up deepest, with the
                    longest codes.
                </p>
            ),
        },
        {
            title: "And again",
            short: "Join 2, B",
            kind: "step",
            frame: at(frame => isMerge(frame, 5)),
            body: (
                <p>
                    The lightest trees are now the new one (2) and B (3). Join them into a tree of
                    weight 5. A joined tree is treated just like a single letter.
                </p>
            ),
        },
        {
            title: "Until one tree is left",
            short: "Join 5, A",
            kind: "step",
            frame: at(frame => isMerge(frame, 13)),
            body: (
                <p>
                    Only two trees remain: 5 and A (8). Joining them gives the final tree, whose
                    root weighs 13, the length of the whole text.
                </p>
            ),
        },
        {
            title: "Read the codes off the branches",
            short: "Codes",
            kind: "result",
            frame: at(frame => frame.phase === "codes"),
            panel: "codes",
            body: (
                <p>
                    Label every left branch 0 and every right branch 1. A letter's code is the path
                    from the root: A = 1, B = 01, C = 000, D = 001. The whole text now takes 20 bits
                    instead of 26.
                </p>
            ),
        },
        {
            title: "No commas needed",
            short: "Decode",
            kind: "result",
            badge: "Decoding",
            frame: TOUR.length - 1,
            panel: "codes",
            body: (
                <p>
                    Letters sit only at leaves, so no code is the start of another. To decode, walk
                    from the root bit by bit and restart at each leaf: 01 → B, 1 → A, 001 → D.
                </p>
            ),
            note: {
                label: "COST",
                text: "With a heap for the lightest trees, building takes O(n log n) for n letters.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
