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
import { heapPosition, TREE_GAP } from "../components/iso/layout";

type Input = { size: number; target: number };

type Phase = "whole" | "divide" | "base" | "combine" | "cost" | "branch" | "fit";

type Frame = {
    phase: Phase;
    /** Deepest level of the split drawn so far. */
    depth: number;
    /** Levels at or below this one have been combined, or null before combining starts. */
    combinedFrom: number | null;
    /** Tree slots on the single branch followed, for the one-branch variation. */
    path: number[];
};

const WIDTH = 12;
const SIZE = 1.1;

function levelOf(slot: number): number {
    return Math.floor(Math.log2(slot + 1));
}

function makeFrames({ size, target }: Input): Frame[] {
    const levels = Math.round(Math.log2(size));
    const frames: Frame[] = [];
    const add = (phase: Phase, depth: number, combinedFrom: number | null, path: number[] = []) =>
        frames.push({ phase, depth, combinedFrom, path: [...path] });

    add("whole", 0, null);
    // divide: each level splits every part in two until parts have one item
    for (let depth = 1; depth <= levels; depth += 1)
        add(depth === levels ? "base" : "divide", depth, null);
    // combine: answers flow back up one level at a time
    for (let depth = levels - 1; depth >= 0; depth -= 1) add("combine", levels, depth);
    add("cost", levels, 0);
    // one branch: keep only the half that holds the target, as binary search does
    const path = [0];
    let low = 0;
    let high = size;
    let slot = 0;
    add("branch", levels, null, path);
    while (high - low > 1) {
        const middle = (low + high) / 2;
        if (target < middle) {
            high = middle;
            slot = 2 * slot + 1;
        } else {
            low = middle;
            slot = 2 * slot + 2;
        }
        path.push(slot);
        add("branch", levels, null, path);
    }
    add("fit", levels, 0);
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const slots = 2 ** (frame.depth + 1) - 1;
    const isBranch = frame.phase === "branch";
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    for (let slot = 0; slot < slots; slot += 1) {
        const level = levelOf(slot);
        const isOnPath = frame.path.includes(slot);
        let tone: BlockTone = "plain";
        if (frame.phase === "base" && level === frame.depth) tone = "tint";
        if (frame.combinedFrom !== null && level >= frame.combinedFrom) tone = "good";
        if (
            frame.combinedFrom !== null &&
            level === frame.combinedFrom &&
            frame.phase === "combine"
        )
            tone = "hot";
        if (isBranch) tone = isOnPath ? "hot" : "faded";
        nodes.push({
            id: slot,
            at: heapPosition(slot, WIDTH, SIZE),
            label: input.size / 2 ** level,
            tone,
        });
        if (slot > 0) {
            const parent = Math.floor((slot - 1) / 2);
            edges.push({
                from: parent,
                to: slot,
                isActive: isBranch && isOnPath,
                isFaded: isBranch && !isOnPath,
            });
        }
    }
    const isCost = frame.phase === "cost";
    const tip = heapPosition(frame.path[frame.path.length - 1] ?? 0, WIDTH, SIZE);

    return (
        <Stage
            label="A problem split in halves, level by level"
            caption="split, solve the small parts, combine"
        >
            <NodeGraph nodes={nodes} edges={edges} size={SIZE} />
            {Array.from({ length: frame.depth + 1 }, (_, level) => (
                <g key={`level-${level}`}>
                    <FloorText
                        at={[-1.4, level * TREE_GAP.y + SIZE / 2, 0]}
                        text={`depth ${level}`}
                        size={13}
                    />
                    <FloorText
                        at={[WIDTH + 1.4, level * TREE_GAP.y + SIZE / 2, 0]}
                        text={isCost ? `${input.size} work` : `depth ${level}`}
                        size={13}
                        isAccent={isCost}
                    />
                </g>
            ))}
            {frame.phase === "whole" ? (
                <Tag
                    at={[WIDTH / 2, SIZE / 2, 0.6]}
                    text={`${input.size} items`}
                    offset={[60, -50]}
                    isAccent
                />
            ) : null}
            {isBranch && frame.path.length > 0 ? (
                <Tag
                    at={[tip[0] + SIZE, tip[1] + SIZE / 2, 0.6]}
                    text="keep one half"
                    offset={[70, -40]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const isBranch = frame.phase === "branch";
    const levels = frame.depth + 1;
    return (
        <SidePanel title="The shape of the work" isHighlighted={panel === "shape"}>
            {Array.from({ length: levels }, (_, level) => {
                const parts = 2 ** level;
                const partSize = input.size / parts;
                const work = isBranch ? partSize : input.size;
                return (
                    <StatRow
                        key={level}
                        label={`depth ${level}`}
                        hint={isBranch ? `1 part of ${partSize}` : `${parts} × ${partSize}`}
                        value={work}
                    />
                );
            })}
            <StatRow
                label="Total"
                hint={isBranch ? "one part per level" : `${levels} levels × ${input.size}`}
                value={isBranch ? levels : levels * input.size}
                isActive
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    whole: [1],
    divide: [4, 5, 6],
    base: [2, 3],
    combine: [7],
    cost: [4, 7],
    branch: [4, 5],
    fit: [],
};

const DEFAULT_INPUT: Input = { size: 8, target: 5 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "divide-and-conquer");

export const divideAndConquer: Lesson<Input, Frame> = {
    id: "divide-and-conquer",
    pseudocode: [
        "solve(problem):",
        "    if problem is tiny:",
        "        return its answer directly",
        "    split problem into two halves",
        "    left = solve(first half)",
        "    right = solve(second half)",
        "    return combine(left, right)",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Too big to do at once",
            short: "The idea",
            kind: "concept",
            frame: at(frame => frame.phase === "whole"),
            body: (
                <p>
                    Some jobs are hard on 8 items but easy on 1. <strong>Divide and conquer</strong>{" "}
                    splits the job into smaller copies of itself, solves those, and joins the
                    answers.
                </p>
            ),
        },
        {
            title: "Divide",
            short: "Divide",
            kind: "step",
            frame: at(frame => frame.phase === "divide" && frame.depth === 1),
            body: (
                <p>
                    Cut the 8 items into two halves of 4. Each half is the same kind of problem,
                    only smaller, so the same function can handle it.
                </p>
            ),
        },
        {
            title: "Until it is trivial",
            short: "Base case",
            kind: "step",
            frame: at(frame => frame.phase === "base"),
            body: (
                <p>
                    Keep halving: 4 becomes 2, 2 becomes 1. A part of one item needs no work at all.
                    That is the base case, and it stops the splitting.
                </p>
            ),
        },
        {
            title: "Combine on the way back",
            short: "Combine",
            kind: "step",
            frame: at(frame => frame.phase === "combine" && frame.combinedFrom === 1),
            body: (
                <p>
                    Going back up, each node joins the answers of its two children. In merge sort,
                    joining means merging two sorted halves into one sorted run.
                </p>
            ),
        },
        {
            title: "Add it up level by level",
            short: "Cost",
            kind: "cost",
            frame: at(frame => frame.phase === "cost"),
            panel: "shape",
            body: (
                <p>
                    Every level touches all 8 items once, just in more pieces. Halving 8 down to 1
                    takes log₂ 8 = 3 steps, so there are 4 levels: about <strong>n log n</strong>{" "}
                    work in total.
                </p>
            ),
        },
        {
            title: "Or follow only one branch",
            short: "One branch",
            kind: "step",
            badge: "Variation",
            frame: at(frame => frame.phase === "branch" && frame.path.length === frame.depth + 1),
            body: (
                <p>
                    Sometimes only one half can hold the answer, so the other is dropped. Binary
                    search works like this: one part per level, <strong>O(log n)</strong> in total.
                </p>
            ),
        },
        {
            title: "When it fits",
            short: "When",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Reach for it when a problem splits into independent parts of the same kind and
                    the answers are cheap to join. Merge sort, quick sort and binary search all
                    follow this shape.
                </p>
            ),
            note: {
                label: "THE FOUR STRATEGIES",
                text: "Brute force tries everything, greedy commits, divide and conquer splits, dynamic programming reuses overlapping parts.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
