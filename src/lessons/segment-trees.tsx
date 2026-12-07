import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { GraphEdge, GraphNode } from "../components/iso/node-graph";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { heapPosition } from "../components/iso/layout";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";

type Input = {
    values: number[];
    query: [number, number];
    update: { index: number; value: number };
};

type Phase = "start" | "build" | "take" | "skip" | "split" | "answer" | "leaf" | "fix" | "done";

type Frame = {
    /** Node sums by 1-based heap index (the children of i are 2i and 2i + 1); null before build. */
    tree: (number | null)[];
    phase: Phase;
    node: number | null;
    /** Nodes whose whole sum the query used. */
    taken: number[];
    /** Nodes the current query or update has touched. */
    touched: number[];
    total: number | null;
};

const WIDTH = 8;
const SIZE = 1.1;

/** The slice of the array each node covers, by heap index. */
function rangesFor(length: number): Map<number, [number, number]> {
    const ranges = new Map<number, [number, number]>();
    const visit = (node: number, low: number, high: number) => {
        ranges.set(node, [low, high]);
        if (low === high) return;
        const middle = Math.floor((low + high) / 2);
        visit(2 * node, low, middle);
        visit(2 * node + 1, middle + 1, high);
    };
    visit(1, 0, length - 1);
    return ranges;
}

function makeFrames({ values, query, update }: Input): Frame[] {
    const ranges = rangesFor(values.length);
    const tree: (number | null)[] = Array.from({ length: 2 * values.length }, () => null);
    const frames: Frame[] = [];
    let taken: number[] = [];
    let touched: number[] = [];
    const add = (phase: Phase, node: number | null, total: number | null = null) =>
        frames.push({
            tree: [...tree],
            phase,
            node,
            taken: [...taken],
            touched: [...touched],
            total,
        });
    const isLeaf = (node: number) => {
        const [low, high] = ranges.get(node) as [number, number];
        return low === high;
    };

    for (const [node, [low]] of ranges) if (isLeaf(node)) tree[node] = values[low];
    add("start", null);
    const build = (node: number) => {
        if (isLeaf(node)) return;
        build(2 * node);
        build(2 * node + 1);
        tree[node] = (tree[2 * node] ?? 0) + (tree[2 * node + 1] ?? 0);
        add("build", node);
    };
    build(1);

    const [from, to] = query;
    const sum = (node: number): number => {
        const [low, high] = ranges.get(node) as [number, number];
        touched.push(node);
        if (high < from || low > to) {
            add("skip", node);
            return 0;
        }
        if (from <= low && high <= to) {
            taken.push(node);
            add("take", node);
            return tree[node] ?? 0;
        }
        add("split", node);
        return sum(2 * node) + sum(2 * node + 1);
    };
    add("answer", 1, sum(1));

    taken = [];
    touched = [];
    let node = [...ranges].find(([key, [low]]) => isLeaf(key) && low === update.index)?.[0] ?? 1;
    tree[node] = update.value;
    touched.push(node);
    add("leaf", node);
    while (node > 1) {
        node = Math.floor(node / 2);
        tree[node] = (tree[2 * node] ?? 0) + (tree[2 * node + 1] ?? 0);
        touched.push(node);
        add("fix", node);
    }
    touched = [];
    add("done", null);
    return frames;
}

function statusText(input: Input, frame: Frame): string {
    const [from, to] = input.query;
    switch (frame.phase) {
        case "build":
            return `${frame.tree[2 * (frame.node ?? 1)]} + ${frame.tree[2 * (frame.node ?? 1) + 1]} = ${frame.tree[frame.node ?? 1]}`;
        case "take":
            return `inside ${from}..${to}: take ${frame.tree[frame.node ?? 1]}`;
        case "skip":
            return "outside the range: skip";
        case "split":
            return "partly inside: ask both children";
        case "answer":
            return `sum of ${from}..${to} = ${frame.total}`;
        case "leaf":
            return `a[${input.update.index}] = ${input.update.value}`;
        case "fix":
            return `recompute: ${frame.tree[frame.node ?? 1]}`;
        case "done":
            return `total is now ${frame.tree[1]}`;
        default:
            return "the array sits in the leaves";
    }
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const ranges = rangesFor(input.values.length);
    const indexes = [...ranges.keys()];
    const nodes: GraphNode[] = indexes.map(index => {
        const value = frame.tree[index];
        let tone: BlockTone = value === null ? "ghost" : "plain";
        if (frame.touched.includes(index)) tone = "tint";
        if (frame.taken.includes(index)) tone = "good";
        if (index === frame.node && frame.phase !== "answer") {
            if (frame.phase === "skip") tone = "faded";
            else if (frame.phase !== "take") tone = "hot";
        }
        if (frame.phase === "build" && index === frame.node) tone = "hot";
        return {
            id: index,
            at: heapPosition(index - 1, WIDTH, SIZE),
            label: value ?? "",
            tone,
        };
    });
    const edges: GraphEdge[] = indexes
        .filter(index => index > 1)
        .map(index => ({
            from: Math.floor(index / 2),
            to: index,
            isActive:
                frame.touched.includes(index) && frame.touched.includes(Math.floor(index / 2)),
        }));
    const anchor = heapPosition((frame.node ?? 1) - 1, WIDTH, SIZE);
    return (
        <Stage label="A segment tree of range sums" caption="each node holds the sum of its range">
            <NodeGraph nodes={nodes} edges={edges} size={SIZE} />
            {indexes.map(index => {
                const [x, y] = heapPosition(index - 1, WIDTH, SIZE);
                const [low, high] = ranges.get(index) as [number, number];
                return (
                    <FloorText
                        key={`range-${index}`}
                        at={[x + SIZE / 2, y + SIZE + 0.45, 0]}
                        text={low === high ? `a[${low}]` : `${low}..${high}`}
                        size={12}
                    />
                );
            })}
            <Tag
                at={[anchor[0] + SIZE, anchor[1] + SIZE / 2, 0.6]}
                text={statusText(input, frame)}
                offset={[100, -60]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const [from, to] = input.query;
    const isUpdate = frame.phase === "leaf" || frame.phase === "fix";
    return (
        <SidePanel
            title="Work done"
            badge={`n = ${input.values.length}`}
            isHighlighted={panel === "work"}
        >
            <StatRow
                label={isUpdate ? "Nodes updated" : "Nodes touched"}
                value={frame.touched.length}
                tickOn={frame.touched.length}
                isActive
            />
            <StatRow label="Whole nodes used" hint="by the query" value={frame.taken.length} />
            <StatRow
                label="Plain loop"
                hint={`sum ${from}..${to} by hand`}
                value={`${to - from + 1} reads`}
            />
            <StatRow label="Query, update" hint="tree" value="O(log n)" />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1, 2],
    build: [3],
    take: [5],
    skip: [6],
    split: [7],
    answer: [4],
    leaf: [8, 9],
    fix: [10],
    done: [8],
};

const DEFAULT_INPUT: Input = {
    values: [5, 2, 1, 4],
    query: [1, 3],
    update: { index: 1, value: 3 },
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "segment-trees");

export const segmentTrees: Lesson<Input, Frame> = {
    id: "segment-trees",
    pseudocode: [
        "build(node, range):",
        "    if range is one slot: node = a[slot]",
        "    else: build both halves; node = left + right",
        "query(node, l, r):",
        "    if node's range is inside [l, r]: return node",
        "    if it does not overlap: return 0",
        "    return query(left, l, r) + query(right, l, r)",
        "update(i, value):",
        "    set the leaf for i to value",
        "    for each node above it: node = left + right",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Range sums that keep changing",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    We want sums of slices of an array, like a[1] + a[2] + a[3], while the values
                    keep changing. A loop costs O(n) per sum. Prefix sums answer in O(1) but cost
                    O(n) after every change.
                </p>
            ),
        },
        {
            title: "Sums of pairs, then pairs of pairs",
            short: "Build",
            kind: "step",
            badge: "Build",
            frame: at(frame => frame.phase === "build" && frame.node === 1),
            body: (
                <p>
                    Put the array in the leaves. Each parent stores the sum of its two children: 5 +
                    2 = 7, 1 + 4 = 5, then 7 + 5 = 12 at the root. Every node is the sum of one
                    range.
                </p>
            ),
        },
        {
            title: "A query takes whole nodes",
            short: "Query",
            kind: "step",
            badge: "Query",
            frame: at(frame => frame.phase === "answer"),
            panel: "work",
            body: (
                <p>
                    For the sum of 1..3, start at the root. A node fully inside the range is used
                    whole: the node for 2..3 gives 5 at once. A node partly inside asks its
                    children. The answer is 2 + 5 = 7.
                </p>
            ),
        },
        {
            title: "An update starts at a leaf",
            short: "Update",
            kind: "step",
            badge: "Update",
            frame: at(frame => frame.phase === "leaf"),
            body: (
                <p>
                    Set a[1] to 3. Only one leaf holds a[1], so change it there. The sums above it
                    are now out of date.
                </p>
            ),
        },
        {
            title: "Then fixes the path above it",
            short: "Fix path",
            kind: "step",
            badge: "Update",
            frame: at(frame => frame.phase === "fix" && frame.node === 1),
            panel: "work",
            body: (
                <p>
                    Climb to the root, recomputing each parent: 5 + 3 = 8, then 8 + 5 = 13. The
                    other half of the tree is untouched.
                </p>
            ),
        },
        {
            title: "Quick both ways",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    The tree is about log₂ n levels tall. A query uses at most a few nodes per level
                    and an update fixes one node per level, so both are <strong>O(log n)</strong>.
                </p>
            ),
            note: {
                label: "COST",
                text: "Build O(n), query O(log n), update O(log n), memory about 2n.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
