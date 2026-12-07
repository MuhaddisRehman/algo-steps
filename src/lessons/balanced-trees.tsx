import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { FloorPoint } from "../components/iso/layout";
import type { GraphEdge, GraphNode } from "../components/iso/node-graph";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { binaryTreeLayout } from "../components/iso/layout";

type Input = { inserts: number[] };

type Phase = "start" | "insert" | "unbalanced" | "rotated" | "done";

type Links = Record<number, number | undefined>;

type Frame = {
    root: number | undefined;
    left: Links;
    right: Links;
    phase: Phase;
    value: number | null;
    /** Node found out of balance, or the node a rotation turned about. */
    pivot: number | null;
    /** Root of the subtree a rotation handed to another parent. */
    moved: number | null;
};

const SIZE = 1.1;

function heightOf(node: number | undefined, left: Links, right: Links): number {
    if (node === undefined) return -1;
    return 1 + Math.max(heightOf(left[node], left, right), heightOf(right[node], left, right));
}

function makeFrames({ inserts }: Input): Frame[] {
    let root: number | undefined;
    const left: Links = {};
    const right: Links = {};
    const frames: Frame[] = [];
    const add = (
        phase: Phase,
        value: number | null,
        pivot: number | null = null,
        moved: number | null = null
    ) => frames.push({ root, left: { ...left }, right: { ...right }, phase, value, pivot, moved });
    const balanceOf = (node: number) =>
        heightOf(left[node], left, right) - heightOf(right[node], left, right);
    const parentOf = (value: number): number | undefined => {
        let node = root;
        let parent: number | undefined;
        while (node !== undefined && node !== value) {
            parent = node;
            node = value < node ? left[node] : right[node];
        }
        return parent;
    };
    const relink = (old: number, replacement: number) => {
        const parent = parentOf(old);
        if (parent === undefined) root = replacement;
        else if (left[parent] === old) left[parent] = replacement;
        else right[parent] = replacement;
    };
    /** Turn the edge between `node` and its child on `side`; returns the subtree that moved across. */
    const rotate = (node: number, side: "left" | "right") => {
        const [down, up] = side === "right" ? [right, left] : [left, right];
        const child = down[node] as number;
        const moved = up[child];
        relink(node, child);
        down[node] = moved;
        up[child] = node;
        return moved ?? null;
    };

    add("start", null);
    for (const value of inserts) {
        const path: number[] = [];
        if (root === undefined) root = value;
        else {
            let node = root;
            for (;;) {
                path.push(node);
                const side = value < node ? left : right;
                const next = side[node];
                if (next === undefined) {
                    side[node] = value;
                    break;
                }
                node = next;
            }
        }
        add("insert", value);
        // walk back up; the first node out of balance is repaired, which fixes the whole tree
        for (const node of path.reverse()) {
            const balance = balanceOf(node);
            if (Math.abs(balance) <= 1) continue;
            add("unbalanced", value, node);
            let moved: number | null;
            if (balance < 0) {
                if (balanceOf(right[node] as number) > 0) rotate(right[node] as number, "left");
                moved = rotate(node, "right");
            } else {
                if (balanceOf(left[node] as number) < 0) rotate(left[node] as number, "right");
                moved = rotate(node, "left");
            }
            add("rotated", value, node, moved);
            break;
        }
    }
    add("done", null);
    return frames;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const positions = binaryTreeLayout(
        frame.root,
        node => frame.left[node as number],
        node => frame.right[node as number]
    );
    const values = [...positions.keys()] as number[];
    const nodes: GraphNode[] = values.map(value => {
        let tone: BlockTone = "plain";
        if (value === frame.value && frame.phase === "insert") tone = "hot";
        if (value === frame.pivot) tone = frame.phase === "unbalanced" ? "hot" : "tint";
        if (value === frame.moved) tone = "good";
        return { id: value, at: positions.get(value) as FloorPoint, label: value, tone };
    });
    const edges: GraphEdge[] = values.flatMap(value =>
        [frame.left[value], frame.right[value]]
            .filter((child): child is number => child !== undefined)
            .map(child => ({
                from: value,
                to: child,
                isActive:
                    frame.phase === "rotated" && (child === frame.pivot || child === frame.moved),
            }))
    );
    const focus = frame.pivot ?? frame.value ?? frame.root;
    const anchor = (focus !== undefined && focus !== null && positions.get(focus)) || [0, 0];
    let message = "";
    if (frame.phase === "insert") message = `insert ${frame.value}`;
    if (frame.phase === "unbalanced" && frame.pivot !== null) {
        const balance =
            heightOf(frame.left[frame.pivot], frame.left, frame.right) -
            heightOf(frame.right[frame.pivot], frame.left, frame.right);
        message = `${frame.pivot} leans ${balance < 0 ? "right" : "left"} by ${Math.abs(balance)}`;
    }
    if (frame.phase === "rotated")
        message =
            frame.moved !== null
                ? `rotated: ${frame.moved} changed parent`
                : `rotated about ${frame.pivot}`;
    if (frame.phase === "done") message = `height ${heightOf(frame.root, frame.left, frame.right)}`;
    return (
        <Stage
            label="An AVL tree keeping itself short"
            caption="subtree heights differ by at most 1"
        >
            <NodeGraph nodes={nodes} edges={edges} size={SIZE} />
            {message ? (
                <Tag
                    at={[anchor[0] + SIZE, anchor[1] + SIZE / 2, 0.6]}
                    text={message}
                    offset={[100, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function countNodes(node: number | undefined, left: Links, right: Links): number {
    if (node === undefined) return 0;
    return 1 + countNodes(left[node], left, right) + countNodes(right[node], left, right);
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const count = countNodes(frame.root, frame.left, frame.right);
    const height = heightOf(frame.root, frame.left, frame.right);
    const plainHeight = Math.max(count - 1, 0);
    return (
        <SidePanel title="How tall" badge={`${count} nodes`} isHighlighted={panel === "height"}>
            <StatRow
                label="Height now"
                hint="edges, root to deepest leaf"
                value={Math.max(height, 0)}
                tickOn={height}
                isActive
            />
            <StatRow
                label="Without rotations"
                hint="sorted input makes a chain"
                value={plainHeight}
            />
            <StatRow
                label="Best possible"
                hint="⌊log₂ n⌋"
                value={count > 0 ? Math.floor(Math.log2(count)) : 0}
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    insert: [1, 2],
    unbalanced: [3, 4],
    rotated: [5, 6, 7],
    done: [8],
};

const DEFAULT_INPUT: Input = { inserts: [10, 20, 30, 40, 50, 60] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "balanced-trees");

export const balancedTrees: Lesson<Input, Frame> = {
    id: "balanced-trees",
    pseudocode: [
        "insert(value):",
        "    insert as in a plain search tree",
        "    for each node on the way back up:",
        "        if its subtree heights differ by 2:",
        "            if the heavy child leans inward:",
        "                rotate that child first",
        "            rotate the node toward its light side",
        "    the height stays O(log n)",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A lopsided tree",
            short: "Lopsided",
            kind: "problem",
            frame: at(frame => frame.phase === "unbalanced"),
            panel: "height",
            body: (
                <p>
                    Sorted values make a plain search tree lean: 10, 20, 30 form a chain, and search
                    becomes a walk down a list. An <strong>AVL tree</strong> forbids this: at every
                    node, the two subtree heights may differ by at most 1. Here 10 is off by 2.
                </p>
            ),
        },
        {
            title: "A rotation",
            short: "Rotate",
            kind: "step",
            badge: "Repair",
            frame: at(frame => frame.phase === "rotated"),
            body: (
                <p>
                    Turn the edge between 10 and 20: 20 moves up to be the root, and 10 becomes its
                    left child. Smaller left, bigger right still holds, and the height drops from 2
                    to 1.
                </p>
            ),
            note: {
                label: "COST",
                text: "A rotation changes three links: O(1), however big the tree.",
                tone: "scale",
            },
        },
        {
            title: "Insert, then check",
            short: "Check",
            kind: "step",
            badge: "Insert",
            frame: at(frame => frame.phase === "unbalanced" && frame.pivot === 30),
            body: (
                <p>
                    40 goes in fine. 50 lands below it, and on the way back up each node checks its
                    balance. 40 leans by 1, which is allowed. 30 leans right by 2: broken.
                </p>
            ),
        },
        {
            title: "Repair where it broke",
            short: "Repair",
            kind: "step",
            badge: "Repair",
            frame: at(frame => frame.phase === "rotated" && frame.pivot === 30),
            body: (
                <p>
                    Rotate at 30, the lowest node out of balance. 40 moves up with 30 and 50 as its
                    children. Only that small part of the tree changes; 20 above it is balanced
                    again too.
                </p>
            ),
        },
        {
            title: "A subtree changes sides",
            short: "Subtree moves",
            kind: "step",
            badge: "Repair",
            frame: at(frame => frame.phase === "rotated" && frame.moved !== null),
            body: (
                <p>
                    60 makes the root, 20, lean right by 2. Rotate there: 40 becomes the root. 40's
                    left child, 30, cannot stay with 40, so it moves across to be 20's right child.
                    It still sits between 20 and 40.
                </p>
            ),
        },
        {
            title: "Short, whatever arrives",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "height",
            body: (
                <p>
                    Six sorted inserts gave height 2 instead of a chain of height 5. An AVL tree
                    stays within about 1.44 log₂ n, so search, insert and delete are all{" "}
                    <strong>O(log n)</strong>.
                </p>
            ),
            note: {
                label: "IN REAL LIFE",
                text: "Libraries often use red-black trees: looser balance, fewer rotations, same O(log n).",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
