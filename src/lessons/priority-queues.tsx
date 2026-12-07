import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { DepthLabels, heapTop, heapTree } from "./heap-tree";

type Patient = { urgency: number; name: string };

type Input = { waiting: Patient[]; arrivals: Patient[] };

type Phase = "start" | "append" | "compare" | "swap" | "settled" | "take" | "move-last" | "done";

type Frame = {
    heap: Patient[];
    phase: Phase;
    pair: [number, number] | null;
    /** Urgency of the patient being pushed or sunk. */
    moving: number | null;
    served: Patient | null;
    swaps: number;
};

function makeFrames({ waiting, arrivals }: Input): Frame[] {
    const heap: Patient[] = [];
    const frames: Frame[] = [];
    let swaps = 0;
    let moving: number | null = null;
    let served: Patient | null = null;
    const add = (phase: Phase, pair: [number, number] | null = null) =>
        frames.push({ heap: [...heap], phase, pair, moving, served, swaps });
    const swap = (a: number, b: number) => {
        [heap[a], heap[b]] = [heap[b], heap[a]];
        swaps += 1;
        add("swap", [a, b]);
    };
    const push = (patient: Patient, isShown: boolean) => {
        heap.push(patient);
        let child = heap.length - 1;
        while (child > 0) {
            const parent = Math.floor((child - 1) / 2);
            if (isShown) add("compare", [parent, child]);
            if (heap[parent].urgency <= heap[child].urgency) break;
            if (isShown) swap(parent, child);
            else [heap[parent], heap[child]] = [heap[child], heap[parent]];
            child = parent;
        }
        if (isShown) add("settled", [child, child]);
    };

    for (const patient of waiting) push(patient, false);
    add("start");
    for (const patient of arrivals) {
        moving = patient.urgency;
        add("append", [heap.length, heap.length]);
        push(patient, true);
    }
    served = heap[0];
    moving = null;
    add("take", [0, 0]);
    heap[0] = heap[heap.length - 1];
    heap.pop();
    moving = heap[0].urgency;
    add("move-last", [0, 0]);
    let parent = 0;
    for (;;) {
        const left = 2 * parent + 1;
        const right = left + 1;
        if (left >= heap.length) break;
        const smaller =
            right < heap.length && heap[right].urgency < heap[left].urgency ? right : left;
        add("compare", [parent, smaller]);
        if (heap[parent].urgency <= heap[smaller].urgency) break;
        swap(parent, smaller);
        parent = smaller;
    }
    add("done", [parent, parent]);
    return frames;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const isPair = (index: number) => frame.pair?.includes(index) ?? false;
    // "append" shows the newcomer before it is pushed: draw it in the next free slot
    const shown =
        frame.phase === "append" && frame.moving !== null
            ? [...frame.heap, { urgency: frame.moving, name: "" }]
            : frame.heap;
    const { nodes, edges } = heapTree(
        shown.map(patient => patient.urgency),
        {
            look: index => {
                let tone: BlockTone = index === 0 ? "tint" : "plain";
                if (isPair(index)) {
                    if (frame.phase === "swap" || frame.phase === "append") tone = "hot";
                    else if (frame.phase === "settled" || frame.phase === "done") tone = "good";
                    else tone = "dark";
                }
                const isLeaving = frame.phase === "take" && index === 0;
                return { tone: isLeaving ? "good" : tone, z: isLeaving ? 1.4 : 0 };
            },
            isActiveEdge: (parent, child) => isPair(parent) && isPair(child),
        }
    );
    let message = "";
    if (frame.phase === "append") message = `arrives: urgency ${frame.moving}`;
    if (frame.phase === "swap") message = "more urgent: swap up";
    if (frame.phase === "settled") message = "in place";
    if (frame.phase === "take" && frame.served) message = `next: ${frame.served.name}`;
    if (frame.phase === "move-last") message = "last leaf to the top";
    if (frame.phase === "done") message = "settled";
    const focus = frame.pair ? frame.pair[frame.pair.length - 1] : 0;

    return (
        <Stage label="A priority queue kept as a min-heap" caption="smaller number = more urgent">
            <DepthLabels count={shown.length} />
            <NodeGraph nodes={nodes} edges={edges} />
            {message ? (
                <Tag at={heapTop(focus)} text={message} offset={[80, -60]} isAccent />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const order = [...frame.heap].sort((a, b) => a.urgency - b.urgency);
    return (
        <SidePanel
            title="Who goes next"
            badge={`${frame.heap.length} waiting`}
            isHighlighted={panel === "queue"}
        >
            {order.map((patient, index) => (
                <StatRow
                    key={patient.name}
                    label={patient.name}
                    hint={index === 0 ? "next" : ""}
                    value={patient.urgency}
                    isActive={index === 0}
                />
            ))}
            {frame.served ? (
                <p className="muted">
                    Served: {frame.served.name} (urgency {frame.served.urgency})
                </p>
            ) : (
                <p className="muted">
                    Sorted here for reading. The heap itself is only half sorted.
                </p>
            )}
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    append: [2],
    compare: [3],
    swap: [4],
    settled: [3],
    take: [6],
    "move-last": [7],
    done: [8],
};

const DEFAULT_INPUT: Input = {
    waiting: [
        { urgency: 3, name: "deep cut" },
        { urgency: 4, name: "sprained ankle" },
        { urgency: 5, name: "rash" },
    ],
    arrivals: [
        { urgency: 6, name: "check-up" },
        { urgency: 1, name: "chest pain" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "priority-queues");

export const priorityQueues: Lesson<Input, Frame> = {
    id: "priority-queues",
    pseudocode: [
        "push(item):",
        "    put item in the next free slot",
        "    while item is more urgent than its parent:",
        "        swap item with its parent",
        "pop():",
        "    next = root",
        "    move the last leaf to the root",
        "    sink it below more urgent children",
        "    return next",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Most urgent first",
            short: "The idea",
            kind: "concept",
            frame: 0,
            panel: "queue",
            body: (
                <p>
                    In an emergency room nobody is served in arrival order. A{" "}
                    <strong>priority queue</strong> always hands out the most urgent item next. Here
                    a smaller number means more urgent.
                </p>
            ),
            note: {
                label: "HOW IT IS BUILT",
                text: "Almost always a binary min-heap: the most urgent item is the root.",
            },
        },
        {
            title: "Push: a routine case",
            short: "Routine",
            kind: "step",
            badge: "Push",
            frame: at(frame => frame.phase === "settled" && frame.moving === 6),
            body: (
                <p>
                    A check-up with urgency 6 joins at the end. Its parent, 4, is more urgent, so it
                    stays at the bottom. One comparison and done.
                </p>
            ),
        },
        {
            title: "Push: an emergency",
            short: "Emergency",
            kind: "step",
            badge: "Push",
            frame: at(frame => frame.phase === "append" && frame.moving === 1),
            body: (
                <p>
                    Chest pain arrives with urgency 1. It also starts in the next free slot, at the
                    bottom of the tree, behind everyone.
                </p>
            ),
        },
        {
            title: "Straight to the front",
            short: "Climb",
            kind: "step",
            badge: "Push",
            frame: at(frame => frame.phase === "settled" && frame.moving === 1),
            body: (
                <p>
                    1 is more urgent than its parent 4, then than 3, so it swaps twice and becomes
                    the root. It jumped the line without anyone else being sorted.
                </p>
            ),
            note: {
                label: "COST",
                text: "A push climbs at most the height of the tree: O(log n).",
                tone: "scale",
            },
        },
        {
            title: "Pop",
            short: "Pop",
            kind: "step",
            badge: "Pop",
            frame: at(frame => frame.phase === "take"),
            body: (
                <p>
                    The doctor is free. Pop takes the root, chest pain. The last leaf moves to the
                    top and sinks until the next most urgent case, the deep cut, is the root.
                </p>
            ),
        },
        {
            title: "Why a heap",
            short: "Trade-off",
            kind: "cost",
            badge: "Trade-off",
            frame: TOUR.length - 1,
            body: (
                <p>
                    A sorted list pops in O(1) but each push may shift everything: O(n). An unsorted
                    list pushes in O(1) but must scan to pop. A heap does both in{" "}
                    <strong>O(log n)</strong>.
                </p>
            ),
            note: {
                label: "WHERE YOU MEET THEM",
                text: "Task schedulers, event simulations, Dijkstra's and Prim's algorithms, and merging sorted lists.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
