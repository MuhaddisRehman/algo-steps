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
import { NodeGraph } from "../components/iso/node-graph";
import { DepthLabels, heapTop, heapTree } from "./heap-tree";

type Input = { values: number[] };

type Phase = "start" | "pick" | "compare" | "swap" | "settled" | "done";

type Frame = {
    heap: number[];
    phase: Phase;
    /** Slot whose subtree is being fixed, counting down from the last parent. */
    current: number;
    /** Slots being compared or swapped. */
    pair: [number, number] | null;
    /** Swaps made while sinking the value picked at `current`. */
    sinkSwaps: number;
    swaps: number;
};

function makeFrames({ values }: Input): Frame[] {
    const heap = [...values];
    const frames: Frame[] = [];
    let swaps = 0;
    let current = heap.length;
    let sinkSwaps = 0;
    const add = (phase: Phase, pair: [number, number] | null = null) =>
        frames.push({ heap: [...heap], phase, current, pair, sinkSwaps, swaps });

    add("start");
    for (current = Math.floor(heap.length / 2) - 1; current >= 0; current -= 1) {
        sinkSwaps = 0;
        add("pick", [current, current]);
        let parent = current;
        for (;;) {
            const left = 2 * parent + 1;
            const right = left + 1;
            if (left >= heap.length) break;
            const smaller = right < heap.length && heap[right] < heap[left] ? right : left;
            add("compare", [parent, smaller]);
            if (heap[parent] <= heap[smaller]) break;
            [heap[parent], heap[smaller]] = [heap[smaller], heap[parent]];
            swaps += 1;
            sinkSwaps += 1;
            add("swap", [parent, smaller]);
            parent = smaller;
        }
        add("settled", [parent, parent]);
    }
    current = -1;
    add("done");
    return frames;
}

/** True when slot `index` heads a subtree that is already a valid heap. */
function isFixed(frame: Frame, index: number): boolean {
    return frame.phase === "done" || index > frame.current || 2 * index + 1 >= frame.heap.length;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const isPair = (index: number) => frame.pair?.includes(index) ?? false;
    const { nodes, edges } = heapTree(frame.heap, {
        look: index => {
            let tone: BlockTone = isFixed(frame, index) ? "tint" : "plain";
            if (frame.phase === "done") tone = index === 0 ? "good" : "tint";
            if (isPair(index)) {
                if (frame.phase === "swap") tone = "hot";
                else if (frame.phase === "settled") tone = "good";
                else tone = "dark";
            }
            return { tone, z: frame.phase === "pick" && index === frame.current ? 0.5 : 0 };
        },
        isActiveEdge: (parent, child) => isPair(parent) && isPair(child),
    });
    let message = "";
    if (frame.phase === "pick") message = `fix slot ${frame.current}`;
    if (frame.phase === "compare" && frame.pair)
        message = `${frame.heap[frame.pair[0]]} vs ${frame.heap[frame.pair[1]]}`;
    if (frame.phase === "swap") message = "swap down";
    if (frame.phase === "settled") message = "in place";
    const focus = frame.pair ? frame.pair[1] : 0;

    return (
        <Stage label="An array turned into a min-heap" caption="fix parents from the bottom up">
            <DepthLabels count={frame.heap.length} />
            <NodeGraph nodes={nodes} edges={edges} />
            {message ? (
                <Tag at={heapTop(focus)} text={message} offset={[70, -60]} isAccent />
            ) : null}
            {frame.phase === "done" ? (
                <Tag at={heapTop(0)} text="a min-heap" offset={[60, -60]} isAccent />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const parents = Math.floor(frame.heap.length / 2);
    return (
        <SidePanel
            title="The array"
            badge={countLabel(frame.swaps, "swap")}
            isHighlighted={panel === "array"}
        >
            <CellRow
                cells={frame.heap.map((value, index) => {
                    let state: CellState | null = isFixed(frame, index) ? "live" : null;
                    if (frame.pair?.includes(index)) state = "hot";
                    if (frame.phase === "done") state = "good";
                    return { label: value, state };
                })}
            />
            <StatRow label="Parents to fix" hint="slots 0 to n/2 − 1" value={parents} />
            <StatRow label="Swaps so far" value={frame.swaps} tickOn={frame.swaps} isActive />
            <p className="muted">Shaded slots already head a valid heap.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    pick: [2],
    compare: [3, 4, 5],
    swap: [6, 7],
    settled: [3],
    done: [8],
};

const DEFAULT_INPUT: Input = { values: [9, 8, 5, 4, 7, 3] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "building-a-heap");

export const buildingAHeap: Lesson<Input, Frame> = {
    id: "building-a-heap",
    pseudocode: [
        "build_heap(a):",
        "    for i from n / 2 - 1 down to 0:",
        "        while i has a child:",
        "            c = the smaller child of i",
        "            if a[i] <= a[c]: stop",
        "            swap a[i] and a[c]",
        "            i = c",
        "    return a",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Any array is a tree",
            short: "The array",
            kind: "problem",
            frame: 0,
            panel: "array",
            body: (
                <p>
                    Read any array level by level and it already has the shape of a heap. It just
                    breaks the rule: 9 sits on top of smaller values. Can we fix it without
                    inserting the items one by one?
                </p>
            ),
        },
        {
            title: "Start at the last parent",
            short: "Last parent",
            kind: "step",
            frame: at(frame => frame.phase === "swap" && frame.current === 2),
            body: (
                <p>
                    Leaves have no children, so each is a tiny heap already. The last slot with a
                    child is <code>n / 2 − 1</code>, here slot 2. Its 5 is bigger than its child 3,
                    so they swap.
                </p>
            ),
        },
        {
            title: "Work backwards",
            short: "Backwards",
            kind: "step",
            frame: at(frame => frame.phase === "swap" && frame.current === 1),
            body: (
                <p>
                    Move one slot to the left. 8 has children 4 and 7. It swaps with the smaller
                    one, 4. Both subtrees below the root are now valid heaps.
                </p>
            ),
        },
        {
            title: "The root sinks",
            short: "Root sinks",
            kind: "step",
            frame: at(frame => frame.current === 0 && frame.sinkSwaps === 1),
            body: (
                <p>
                    Last comes the root. 9 is bigger than both children, so it swaps with the
                    smaller one, 3. The smallest value is now on top.
                </p>
            ),
        },
        {
            title: "As far as it needs to",
            short: "Keep sinking",
            kind: "step",
            frame: at(frame => frame.current === 0 && frame.sinkSwaps === 2),
            body: (
                <p>
                    9 is still bigger than its new child 5, so it sinks one more level. It stops at
                    a leaf. A value only goes as deep as it has to.
                </p>
            ),
        },
        {
            title: "Cheaper than it looks",
            short: "Cost",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "array",
            body: (
                <p>
                    The array is a min-heap after only four swaps. Most slots sit near the bottom,
                    where there is little room to sink, and only the root can fall the whole height.
                </p>
            ),
            note: {
                label: "COST",
                text: "Building bottom-up costs O(n), less than the O(n log n) of n separate inserts.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
