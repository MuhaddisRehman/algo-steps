import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";
import { heapSpot, heapTop, heapTree } from "./heap-tree";

type Input = { stream: number[] };

type Half = "low" | "high";

type Phase = "start" | "add" | "rebalance";

type Frame = {
    /** Max-heap of the smaller half. */
    low: number[];
    /** Min-heap of the larger half. */
    high: number[];
    phase: Phase;
    value: number | null;
    /** Heap the value went into (or, when rebalancing, the heap it moved to). */
    side: Half | null;
    count: number;
    median: number | null;
};

const WIDTH = 5;
const LOW_ORIGIN: [number, number] = [0, 0];
const HIGH_ORIGIN: [number, number] = [7.5, 0];

/** Pushes into a heap where `isAbove(a, b)` says a belongs above b. */
function heapPush(heap: number[], value: number, isAbove: (a: number, b: number) => boolean) {
    heap.push(value);
    let child = heap.length - 1;
    while (child > 0) {
        const parent = Math.floor((child - 1) / 2);
        if (!isAbove(heap[child], heap[parent])) break;
        [heap[parent], heap[child]] = [heap[child], heap[parent]];
        child = parent;
    }
}

/** Removes and returns the top of a heap ordered by `isAbove`. */
function heapPop(heap: number[], isAbove: (a: number, b: number) => boolean): number {
    const top = heap[0];
    const last = heap.pop() as number;
    if (heap.length === 0) return top;
    heap[0] = last;
    let parent = 0;
    for (;;) {
        const left = 2 * parent + 1;
        const right = left + 1;
        let best = parent;
        if (left < heap.length && isAbove(heap[left], heap[best])) best = left;
        if (right < heap.length && isAbove(heap[right], heap[best])) best = right;
        if (best === parent) return top;
        [heap[parent], heap[best]] = [heap[best], heap[parent]];
        parent = best;
    }
}

const isBigger = (a: number, b: number) => a > b;
const isSmaller = (a: number, b: number) => a < b;

function makeFrames({ stream }: Input): Frame[] {
    const low: number[] = [];
    const high: number[] = [];
    const frames: Frame[] = [];
    let count = 0;
    const median = () => {
        if (low.length === 0) return null;
        return low.length > high.length ? low[0] : (low[0] + high[0]) / 2;
    };
    const add = (phase: Phase, value: number | null, side: Half | null) =>
        frames.push({
            low: [...low],
            high: [...high],
            phase,
            value,
            side,
            count,
            median: low.length >= high.length && low.length - high.length <= 1 ? median() : null,
        });

    add("start", null, null);
    for (const value of stream) {
        count += 1;
        const side: Half = low.length === 0 || value <= low[0] ? "low" : "high";
        if (side === "low") heapPush(low, value, isBigger);
        else heapPush(high, value, isSmaller);
        add("add", value, side);
        if (high.length > low.length) {
            const moved = heapPop(high, isSmaller);
            heapPush(low, moved, isBigger);
            add("rebalance", moved, "low");
        } else if (low.length > high.length + 1) {
            const moved = heapPop(low, isBigger);
            heapPush(high, moved, isSmaller);
            add("rebalance", moved, "high");
        }
    }
    return frames;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const lookFor = (side: Half, heap: number[]) => (index: number) => {
        let tone: BlockTone = index === 0 ? "tint" : "plain";
        if (heap[index] === frame.value && frame.side === side) tone = "hot";
        return { tone };
    };
    const low = heapTree(frame.low, {
        width: WIDTH,
        origin: LOW_ORIGIN,
        id: index => `low-${frame.low[index]}`,
        look: lookFor("low", frame.low),
    });
    const high = heapTree(frame.high, {
        width: WIDTH,
        origin: HIGH_ORIGIN,
        id: index => `high-${frame.high[index]}`,
        look: lookFor("high", frame.high),
    });
    const isLopsided = frame.median === null && frame.count > 0;
    const middle: [number, number, number] = [
        (heapSpot(0, WIDTH, LOW_ORIGIN)[0] + heapSpot(0, WIDTH, HIGH_ORIGIN)[0]) / 2 + 0.55,
        0.5,
        0.6,
    ];

    return (
        <Stage label="Two heaps that split a stream in half" caption="max-heap | min-heap">
            <FloorText at={[WIDTH / 2, -1.2, 0]} text="smaller half (max on top)" size={12} />
            <FloorText
                at={[HIGH_ORIGIN[0] + WIDTH / 2, -1.2, 0]}
                text="larger half (min on top)"
                size={12}
            />
            <NodeGraph
                nodes={[...low.nodes, ...high.nodes]}
                edges={[...low.edges, ...high.edges]}
            />
            {frame.count > 0 ? (
                <Tag
                    at={middle}
                    text={isLopsided ? "sizes off by two" : `median = ${frame.median}`}
                    offset={[0, -80]}
                    isAccent
                />
            ) : null}
            {frame.phase === "rebalance" && frame.value !== null ? (
                <Tag
                    at={heapTop(0, WIDTH, frame.side === "low" ? LOW_ORIGIN : HIGH_ORIGIN)}
                    text={`${frame.value} crossed over`}
                    offset={[-40, 70]}
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="The two halves"
            badge={`${frame.count} of ${input.stream.length}`}
            isHighlighted={panel === "halves"}
        >
            <CellRow
                cells={input.stream.map((value, index) => ({
                    label: value,
                    state:
                        index < frame.count ? (index === frame.count - 1 ? "hot" : "good") : null,
                }))}
            />
            <StatRow label="Smaller half" hint="biggest on top" value={frame.low[0] ?? "–"} />
            <StatRow label="Larger half" hint="smallest on top" value={frame.high[0] ?? "–"} />
            <StatRow label="Sizes" value={`${frame.low.length} | ${frame.high.length}`} />
            <StatRow
                label="Median"
                value={frame.median ?? "–"}
                tickOn={frame.median ?? ""}
                isActive
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    add: [2, 3, 4],
    rebalance: [5, 6, 7],
};

const DEFAULT_INPUT: Input = { stream: [5, 8, 2, 9, 7] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "median-of-a-stream");

export const medianOfAStream: Lesson<Input, Frame> = {
    id: "median-of-a-stream",
    pseudocode: [
        "add(x):",
        "    if low is empty or x <= low.top:",
        "        push x into low (a max-heap)",
        "    else: push x into high (a min-heap)",
        "    if one side has too many:",
        "        move its top to the other side",
        "median = low.top, or the mean of both tops",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "The middle of a moving list",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Numbers keep arriving, and after each one we want the <strong>median</strong>,
                    the middle value. Sorting the whole list every time is far too slow.
                </p>
            ),
        },
        {
            title: "A heap each side",
            short: "Two heaps",
            kind: "step",
            badge: "Setup",
            frame: at(frame => frame.phase === "add" && frame.count === 2),
            panel: "halves",
            body: (
                <p>
                    Keep the smaller half in a max-heap and the larger half in a min-heap. Their two
                    roots meet in the middle: here 5 and 8, so the median is 6.5.
                </p>
            ),
        },
        {
            title: "Which side does it belong to?",
            short: "Add 2",
            kind: "step",
            badge: "Add",
            frame: at(frame => frame.phase === "add" && frame.value === 2),
            body: (
                <p>
                    2 is not bigger than 5, the top of the smaller half, so it joins the left heap.
                    The left side now has one extra, and its top 5 is the median.
                </p>
            ),
        },
        {
            title: "Even again",
            short: "Add 9",
            kind: "step",
            badge: "Add",
            frame: at(frame => frame.phase === "add" && frame.value === 9),
            body: (
                <p>
                    9 is bigger than 5, so it goes right. Both sides hold two numbers, and the
                    median is the mean of the tops: (5 + 8) / 2 = 6.5.
                </p>
            ),
        },
        {
            title: "Lopsided",
            short: "Add 7",
            kind: "step",
            badge: "Add",
            frame: at(frame => frame.phase === "add" && frame.value === 7),
            body: (
                <p>
                    7 is bigger than 5 and goes right too. Now the larger half has three numbers and
                    the smaller half two. The roots no longer sit at the middle.
                </p>
            ),
        },
        {
            title: "Pass one across",
            short: "Rebalance",
            kind: "step",
            badge: "Rebalance",
            frame: at(frame => frame.phase === "rebalance"),
            panel: "halves",
            body: (
                <p>
                    Pop the smallest of the larger half, 7, and push it into the smaller half. The
                    left side is one bigger again, so its top, 7, is the median.
                </p>
            ),
            note: {
                label: "COST",
                text: "Each new number costs a few heap operations, O(log n), and reading the median is O(1).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
