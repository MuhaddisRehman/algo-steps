import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorEdge } from "../components/iso/floor-edge";

type Input = { pushes: number[] };

type Phase = "start" | "append" | "compare" | "swap" | "settled" | "take" | "move-last" | "done";

type Frame = {
    heap: number[];
    phase: Phase;
    /** Heap positions being compared or swapped. */
    pair: [number, number] | null;
    removed: number | null;
    swaps: number;
};

const WIDTH = 8;
const Y_GAP = 2.4;
const SIZE = 1.1;

function makeFrames({ pushes }: Input): Frame[] {
    const heap: number[] = [];
    const frames: Frame[] = [];
    let swaps = 0;
    let removed: number | null = null;
    const add = (phase: Phase, pair: [number, number] | null = null) =>
        frames.push({ heap: [...heap], phase, pair, removed, swaps });
    const swap = (a: number, b: number) => {
        [heap[a], heap[b]] = [heap[b], heap[a]];
        swaps += 1;
        add("swap", [a, b]);
    };

    add("start");
    for (const value of pushes) {
        heap.push(value);
        let child = heap.length - 1;
        add("append", [child, child]);
        while (child > 0) {
            const parent = Math.floor((child - 1) / 2);
            add("compare", [parent, child]);
            if (heap[parent] <= heap[child]) break;
            swap(parent, child);
            child = parent;
        }
        add("settled", [child, child]);
    }
    // pop the smallest
    removed = heap[0];
    add("take", [0, 0]);
    heap[0] = heap[heap.length - 1];
    heap.pop();
    add("move-last", [0, 0]);
    let parent = 0;
    for (;;) {
        const leftChild = 2 * parent + 1;
        const rightChild = leftChild + 1;
        let smallest = parent;
        if (leftChild < heap.length && heap[leftChild] < heap[smallest]) smallest = leftChild;
        if (rightChild < heap.length && heap[rightChild] < heap[smallest]) smallest = rightChild;
        if (leftChild < heap.length)
            add("compare", [parent, smallest === parent ? leftChild : smallest]);
        if (smallest === parent) break;
        swap(parent, smallest);
        parent = smallest;
    }
    add("done");
    return frames;
}

function place(index: number): [number, number] {
    const depth = Math.floor(Math.log2(index + 1));
    const position = index + 1 - 2 ** depth;
    const slot = WIDTH / 2 ** depth;
    return [(position + 0.5) * slot - SIZE / 2, depth * Y_GAP];
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const order = frame.heap
        .map((value, index) => ({ value, index }))
        .sort((a, b) => {
            const [ax, ay] = place(a.index);
            const [bx, by] = place(b.index);
            return ax + ay - (bx + by);
        });
    const isPair = (index: number) => frame.pair !== null && frame.pair.includes(index);

    return (
        <Stage label="A min-heap drawn as a tree" caption="every parent ≤ its children">
            {frame.heap.map((_, index) => {
                if (index === 0) return null;
                const [x, y] = place(index);
                const [px, py] = place(Math.floor((index - 1) / 2));
                return (
                    <FloorEdge
                        key={`edge-${index}`}
                        from={[px + SIZE / 2, py + SIZE / 2, 0]}
                        to={[x + SIZE / 2, y + SIZE / 2, 0]}
                        isActive={isPair(index) && isPair(Math.floor((index - 1) / 2))}
                    />
                );
            })}
            {order.map(({ value, index }) => {
                const [x, y] = place(index);
                let tone: BlockTone = index === 0 ? "tint" : "plain";
                if (isPair(index)) {
                    if (frame.phase === "swap" || frame.phase === "append") tone = "hot";
                    else if (frame.phase === "settled" || frame.phase === "done") tone = "good";
                    else tone = "dark";
                }
                const isLeaving = frame.phase === "take" && index === 0;
                return (
                    <Block
                        key={value}
                        x={x}
                        y={y}
                        z={isLeaving ? 1.4 : 0}
                        w={SIZE}
                        d={SIZE}
                        h={0.6}
                        label={value}
                        tone={isLeaving ? "good" : tone}
                    />
                );
            })}
            {frame.removed !== null && frame.phase !== "take" ? (
                <Block
                    key={`removed-${frame.removed}`}
                    x={place(0)[0] - 3}
                    y={-1.8}
                    z={0.6}
                    w={SIZE}
                    d={SIZE}
                    h={0.6}
                    label={frame.removed}
                    tone="good"
                />
            ) : null}
            {frame.phase === "take" ? (
                <Tag
                    at={[place(0)[0] - 2, -1.2, 1.2]}
                    text="pop: smallest leaves"
                    offset={[-40, -60]}
                    isAccent
                />
            ) : null}
            {frame.phase === "compare" && frame.pair ? (
                <Tag
                    at={[place(frame.pair[1])[0] + SIZE, place(frame.pair[1])[1] + SIZE / 2, 0.6]}
                    text={`${frame.heap[frame.pair[0]]} vs ${frame.heap[frame.pair[1]]}`}
                    offset={[60, -50]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="The heap"
                badge={countLabel(frame.swaps, "swap")}
                isHighlighted={panel === "array"}
            >
                <CellRow
                    cells={frame.heap.map((value, index) => {
                        let state: CellState | null = index === 0 ? "live" : null;
                        if (frame.pair?.includes(index)) state = "hot";
                        return { label: value, state };
                    })}
                />
                <p className="muted" style={{ marginTop: 8 }}>
                    Children of slot i live at 2i + 1 and 2i + 2. No pointers needed.
                </p>
            </SidePanel>
            <SidePanel title="What it costs" isHighlighted={panel === "cost"}>
                {[
                    ["Peek at the smallest", "it is always the root", "O(1)"],
                    ["Push", "climb at most the height", "O(log n)"],
                    ["Pop", "sink at most the height", "O(log n)"],
                ].map(([name, detail, cost]) => (
                    <StatRow key={name} label={name} hint={detail} value={cost} />
                ))}
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    append: [2],
    compare: [3, 4],
    swap: [5],
    settled: [3],
    take: [7],
    "move-last": [8],
    done: [9],
};

const DEFAULT_INPUT: Input = { pushes: [8, 5, 9, 3, 7] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "binary-heaps");

export const binaryHeaps: Lesson<Input, Frame> = {
    id: "binary-heaps",
    pseudocode: [
        "push(value):",
        "    append value as the last leaf",
        "    while value has a parent and",
        "          parent > value:",
        "        swap value with its parent",
        "pop():",
        "    smallest = root",
        "    move the last leaf to the root",
        "    swap it down with its smaller child until in order",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Smallest on top",
            short: "The rule",
            kind: "concept",
            frame: at(frame => frame.phase === "settled" && frame.heap.length === 3),
            body: (
                <p>
                    A min-heap is a tree where every parent is at most its children. So the smallest
                    item is always the root, ready to be read at once. Siblings can be in any order.
                </p>
            ),
            note: {
                label: "TWO KINDS",
                text: "A max-heap flips the rule: every parent is at least its children, so the biggest sits on top.",
            },
        },
        {
            title: "Really an array",
            short: "Array",
            kind: "concept",
            badge: "Storage",
            frame: at(frame => frame.phase === "settled" && frame.heap.length === 3),
            panel: "array",
            body: (
                <p>
                    The tree is only a picture. The heap lives in a plain array, level by level. The
                    children of slot <code>i</code> are slots <code>2i + 1</code> and{" "}
                    <code>2i + 2</code>, so no pointers are needed.
                </p>
            ),
        },
        {
            title: "Insert at the end",
            short: "Append",
            kind: "step",
            badge: "Insert",
            frame: at(frame => frame.phase === "append" && frame.pair?.[0] === 3),
            panel: "array",
            body: (
                <p>
                    A new value, 3, goes into the next free slot at the end of the array. The tree
                    stays complete, but 3 may now be smaller than its parent.
                </p>
            ),
        },
        {
            title: "Sift up",
            short: "Sift up",
            kind: "step",
            badge: "Insert",
            frame: at(frame => frame.phase === "settled" && frame.swaps === 3),
            body: (
                <p>
                    While 3 is smaller than its parent, the two swap. It passes 8, then 5, and stops
                    at the root.
                </p>
            ),
            note: {
                label: "COST",
                text: "At most one swap per level, and a complete tree has about log₂ n levels: O(log n).",
                tone: "scale",
            },
        },
        {
            title: "Take the smallest",
            short: "Pop",
            kind: "step",
            badge: "Remove",
            frame: at(frame => frame.phase === "take"),
            body: (
                <p>
                    Popping takes the root, 3. Now the top is empty, and the last leaf, 7, moves up
                    to fill it so the tree stays complete.
                </p>
            ),
        },
        {
            title: "Sift down",
            short: "Sift down",
            kind: "step",
            badge: "Remove",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    7 is bigger than its smaller child 5, so they swap. Next to 8 it is in order, so
                    it stops. The new root, 5, is the next smallest.
                </p>
            ),
            note: {
                label: "COST",
                text: "Sinking also walks one path from the root down: O(log n).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
