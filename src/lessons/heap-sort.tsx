import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { NodeGraph } from "../components/iso/node-graph";
import { DepthLabels, heapTop, heapTree } from "./heap-tree";

type Input = { values: number[] };

type Phase = "start" | "to-end" | "compare" | "swap" | "repaired" | "done";

type Frame = {
    array: number[];
    /** Slots before this index still form the max-heap; the rest are sorted. */
    heapSize: number;
    phase: Phase;
    pair: [number, number] | null;
    swaps: number;
};

const TREE_ORIGIN: [number, number] = [-0.4, 3];
const TREE_WIDTH = 7;

function makeFrames({ values }: Input): Frame[] {
    const array = [...values];
    const frames: Frame[] = [];
    let heapSize = array.length;
    let swaps = 0;
    const add = (phase: Phase, pair: [number, number] | null = null) =>
        frames.push({ array: [...array], heapSize, phase, pair, swaps });
    const swap = (a: number, b: number) => {
        [array[a], array[b]] = [array[b], array[a]];
        swaps += 1;
    };

    add("start", [0, 0]);
    for (let end = array.length - 1; end > 0; end -= 1) {
        swap(0, end);
        heapSize = end;
        add("to-end", [0, end]);
        let parent = 0;
        for (;;) {
            const left = 2 * parent + 1;
            const right = left + 1;
            if (left >= heapSize) break;
            const bigger = right < heapSize && array[right] > array[left] ? right : left;
            add("compare", [parent, bigger]);
            if (array[parent] >= array[bigger]) break;
            swap(parent, bigger);
            add("swap", [parent, bigger]);
            parent = bigger;
        }
        add("repaired", [0, 0]);
    }
    heapSize = 0;
    add("done");
    return frames;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const isPair = (index: number) => frame.pair?.includes(index) ?? false;
    const cells = frame.array.map((value, index) => {
        let tone: BlockTone = index >= frame.heapSize ? "good" : "plain";
        if (isPair(index) && frame.phase !== "done") tone = "hot";
        return { label: value, tone, key: value };
    });
    const heap = frame.array.slice(0, frame.heapSize);
    const { nodes, edges } = heapTree(heap, {
        width: TREE_WIDTH,
        origin: TREE_ORIGIN,
        look: index => {
            let tone: BlockTone = index === 0 ? "tint" : "plain";
            if (isPair(index)) tone = frame.phase === "compare" ? "dark" : "hot";
            if (frame.phase === "repaired" && index === 0) tone = "good";
            return { tone };
        },
        isActiveEdge: (parent, child) => isPair(parent) && isPair(child),
    });
    let message = "";
    if (frame.phase === "start") message = `biggest: ${frame.array[0]}`;
    if (frame.phase === "to-end") message = `${frame.array[frame.heapSize]} to the end`;
    if (frame.phase === "swap") message = "sink below the bigger child";
    if (frame.phase === "repaired") message = `heap again, top ${frame.array[0]}`;

    return (
        <Stage label="Heap sort: the heap shrinks as the sorted end grows" caption="max-heap">
            <BlockRow cells={cells} range={frame.heapSize > 0 ? [0, frame.heapSize - 1] : null} />
            <DepthLabels count={heap.length} origin={TREE_ORIGIN} />
            <NodeGraph nodes={nodes} edges={edges} />
            {message && heap.length > 0 ? (
                <Tag
                    at={heapTop(0, TREE_WIDTH, TREE_ORIGIN)}
                    text={message}
                    offset={[110, 30]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const sorted = frame.array.length - frame.heapSize;
    return (
        <SidePanel
            title="In the array"
            badge={countLabel(frame.swaps, "swap")}
            isHighlighted={panel === "array"}
        >
            <CellRow
                cells={frame.array.map((value, index) => {
                    let state: CellState = index >= frame.heapSize ? "good" : "live";
                    if (frame.pair?.includes(index) && frame.phase !== "done") state = "hot";
                    return { label: value, state };
                })}
            />
            <StatRow label="Heap part" hint="front of the array" value={frame.heapSize} />
            <StatRow label="Sorted part" hint="back of the array" value={sorted} isActive />
            <p className="muted">No second array: the heap and the result share the same slots.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1, 2],
    "to-end": [3, 4],
    compare: [5],
    swap: [5],
    repaired: [5],
    done: [6],
};

const DEFAULT_INPUT: Input = { values: [9, 8, 7, 3, 4, 5] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "heap-sort");

export const heapSort: Lesson<Input, Frame> = {
    id: "heap-sort",
    pseudocode: [
        "heap_sort(a):",
        "    build a max-heap from a",
        "    for end from n - 1 down to 1:",
        "        swap a[0] and a[end]",
        "        sink a[0] within a[0 .. end - 1]",
        "    return a",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A heap knows its biggest",
            short: "Idea",
            kind: "idea",
            frame: 0,
            panel: "array",
            body: (
                <p>
                    This array is already a <strong>max-heap</strong>: every parent is at least its
                    children, so the biggest value, 9, is in slot 0. That is exactly the value that
                    belongs at the end of a sorted array.
                </p>
            ),
        },
        {
            title: "Swap it to the end",
            short: "To the end",
            kind: "step",
            frame: at(frame => frame.phase === "to-end" && frame.heapSize === 5),
            body: (
                <p>
                    Swap the root with the last slot. 9 is now in its final place, and the heap
                    shrinks by one so it never touches 9 again.
                </p>
            ),
        },
        {
            title: "Repair the heap",
            short: "Repair",
            kind: "step",
            frame: at(frame => frame.phase === "repaired" && frame.heapSize === 5),
            body: (
                <p>
                    The 5 that landed on top is too small. It sinks below its bigger child 8, and
                    the heap rule holds again with 8 on top.
                </p>
            ),
        },
        {
            title: "Again",
            short: "Again",
            kind: "step",
            frame: at(frame => frame.phase === "repaired" && frame.heapSize === 4),
            body: (
                <p>
                    8 swaps to the new end, next to 9. The 4 that replaced it sinks below 7. The
                    sorted part at the back grows by one each round.
                </p>
            ),
        },
        {
            title: "And again",
            short: "And again",
            kind: "step",
            frame: at(frame => frame.phase === "repaired" && frame.heapSize === 3),
            body: (
                <p>
                    7 goes to the end, then 3 sinks below 5. Swap the top to the end, repair, and
                    repeat.
                </p>
            ),
        },
        {
            title: "Until the heap is gone",
            short: "Sorted",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "array",
            body: (
                <p>
                    When the heap has one item left, the array is sorted: 3, 4, 5, 7, 8, 9. It used
                    no extra memory beyond a few variables.
                </p>
            ),
            note: {
                label: "COST",
                text: "n rounds of one O(log n) repair: O(n log n) every time, in place. It is not stable.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
