import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { NodeGraph } from "../components/iso/node-graph";
import { onShelf, slotX } from "../components/iso/layout";
import { DepthLabels, heapTop, heapTree } from "./heap-tree";

type Input = { stream: number[]; k: number };

type Phase = "start" | "fill" | "compare" | "replace" | "swap" | "kept" | "reject" | "done";

type Frame = {
    heap: number[];
    phase: Phase;
    /** Position in the stream of the value being handled, or -1. */
    position: number;
    pair: [number, number] | null;
    rejected: number;
};

const TREE_ORIGIN: [number, number] = [0, 3];
const TREE_WIDTH = 6;

function makeFrames({ stream, k }: Input): Frame[] {
    const heap: number[] = [];
    const frames: Frame[] = [];
    let position = -1;
    let rejected = 0;
    const add = (phase: Phase, pair: [number, number] | null = null) =>
        frames.push({ heap: [...heap], phase, position, pair, rejected });

    add("start");
    stream.forEach((value, index) => {
        position = index;
        if (heap.length < k) {
            heap.push(value);
            let child = heap.length - 1;
            while (child > 0 && heap[Math.floor((child - 1) / 2)] > heap[child]) {
                const parent = Math.floor((child - 1) / 2);
                [heap[parent], heap[child]] = [heap[child], heap[parent]];
                child = parent;
            }
            add("fill", [child, child]);
            return;
        }
        add("compare", [0, 0]);
        if (value <= heap[0]) {
            rejected += 1;
            add("reject", [0, 0]);
            return;
        }
        heap[0] = value;
        add("replace", [0, 0]);
        let parent = 0;
        for (;;) {
            const left = 2 * parent + 1;
            const right = left + 1;
            if (left >= heap.length) break;
            const smaller = right < heap.length && heap[right] < heap[left] ? right : left;
            if (heap[parent] <= heap[smaller]) break;
            [heap[parent], heap[smaller]] = [heap[smaller], heap[parent]];
            add("swap", [parent, smaller]);
            parent = smaller;
        }
        add("kept", [parent, parent]);
    });
    position = -1;
    add("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const value = frame.position >= 0 ? input.stream[frame.position] : null;
    const cells: RowCell[] = input.stream.map((item, index) => {
        let tone: BlockTone = "plain";
        if (index < frame.position || frame.phase === "done")
            tone = frame.heap.includes(item) ? "good" : "faded";
        if (index === frame.position) tone = frame.phase === "reject" ? "faded" : "hot";
        return { label: item, tone, isLifted: index === frame.position };
    });
    const isPair = (index: number) => frame.pair?.includes(index) ?? false;
    const { nodes, edges } = heapTree(frame.heap, {
        width: TREE_WIDTH,
        origin: TREE_ORIGIN,
        look: index => {
            let tone: BlockTone = index === 0 ? "tint" : "plain";
            if (frame.phase === "done") tone = "good";
            if (isPair(index)) {
                if (frame.phase === "compare" || frame.phase === "reject") tone = "dark";
                else if (frame.phase === "kept" || frame.phase === "fill") tone = "good";
                else tone = "hot";
            }
            return { tone };
        },
        isActiveEdge: (parent, child) => isPair(parent) && isPair(child),
    });
    let message = "";
    if (frame.phase === "compare") message = `${value} vs smallest kept ${frame.heap[0]}`;
    if (frame.phase === "reject") message = `${value} ≤ ${frame.heap[0]}: drop it`;
    if (frame.phase === "replace") message = `${value} replaces the root`;
    if (frame.phase === "kept") message = "back in order";
    if (frame.phase === "done")
        message = `top ${input.k}: ${[...frame.heap].sort((a, b) => a - b).join(", ")}`;

    return (
        <Stage label="Keeping the biggest three in a small min-heap" caption={`k = ${input.k}`}>
            <BlockRow cells={cells} />
            {value !== null ? (
                <Tag
                    at={[slotX(frame.position) + 0.5, 0.5, onShelf() + 0.9]}
                    text={`next: ${value}`}
                    offset={[0, -60]}
                />
            ) : null}
            <DepthLabels count={frame.heap.length} origin={TREE_ORIGIN} />
            <NodeGraph nodes={nodes} edges={edges} />
            {message ? (
                <Tag
                    at={heapTop(frame.pair?.[1] ?? 0, TREE_WIDTH, TREE_ORIGIN)}
                    text={message}
                    offset={[90, 40]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const seen = frame.phase === "done" ? input.stream.length : frame.position + 1;
    return (
        <SidePanel title="So far" badge={`${seen} seen`} isHighlighted={panel === "kept"}>
            <CellRow
                cells={[...frame.heap]
                    .sort((a, b) => b - a)
                    .map(value => ({
                        key: value,
                        label: value,
                        state: value === frame.heap[0] ? "hot" : "good",
                    }))}
                emptyLabel="empty"
            />
            <StatRow label="Kept" hint={`at most k = ${input.k}`} value={frame.heap.length} />
            <StatRow label="Dropped at a glance" value={frame.rejected} />
            <StatRow label="Bar to beat" hint="the root" value={frame.heap[0] ?? "–"} isActive />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    fill: [3, 4],
    compare: [5],
    replace: [6],
    swap: [7],
    kept: [7],
    reject: [5],
    done: [8],
};

const DEFAULT_INPUT: Input = { stream: [5, 9, 2, 7, 1, 8], k: 3 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "top-k");

export const topK: Lesson<Input, Frame> = {
    id: "top-k",
    pseudocode: [
        "top_k(stream, k):",
        "    for x in stream:",
        "        if heap has fewer than k items:",
        "            push x",
        "        else if x > heap.root:",
        "            replace the root with x",
        "            sink it into place",
        "    return heap",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "The three biggest",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Numbers arrive one by one, maybe millions of them. We want the{" "}
                    <strong>three biggest</strong> at any moment, without keeping or sorting
                    everything.
                </p>
            ),
        },
        {
            title: "Fill the heap",
            short: "Fill",
            kind: "step",
            badge: "Setup",
            frame: at(frame => frame.phase === "fill" && frame.position === 2),
            panel: "kept",
            body: (
                <p>
                    The first three numbers go straight into a min-heap. Its root, 2, is the
                    smallest of the three we keep.
                </p>
            ),
            note: {
                label: "THE IDEA",
                text: "To keep the biggest, use a min-heap: the root is the weakest member, the one to beat.",
                tone: "idea",
            },
        },
        {
            title: "A newcomer",
            short: "Compare",
            kind: "step",
            badge: "Compare",
            frame: at(frame => frame.phase === "compare" && frame.position === 3),
            body: (
                <p>
                    7 arrives. Compare it with the root only. 7 beats 2, so 2 no longer belongs in
                    the top three.
                </p>
            ),
        },
        {
            title: "Swap it in",
            short: "Replace",
            kind: "step",
            badge: "Replace",
            frame: at(frame => frame.phase === "kept" && frame.position === 3),
            body: (
                <p>
                    7 takes the root's place, then sinks below the smaller child 5. Now 5 is the bar
                    to beat.
                </p>
            ),
        },
        {
            title: "Not good enough",
            short: "Drop",
            kind: "step",
            badge: "Compare",
            frame: at(frame => frame.phase === "reject"),
            body: (
                <p>
                    1 is not bigger than the root 5, so it cannot be in the top three. It is dropped
                    after a single comparison.
                </p>
            ),
        },
        {
            title: "The answer so far",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "kept",
            body: (
                <p>
                    8 replaces 5 and sinks. The heap now holds 7, 8 and 9: the three biggest of
                    everything seen, and it never held more than three numbers.
                </p>
            ),
            note: {
                label: "COST",
                text: "Each number costs at most O(log k), so n numbers cost O(n log k) with only k kept in memory.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
