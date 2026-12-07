import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Operation = { kind: "enqueue"; value: number } | { kind: "front" } | { kind: "dequeue" };

type Input = { operations: Operation[] };

type Phase = "start" | "enqueue" | "front" | "dequeue" | "empty";

type Item = { id: number; value: number };

type Frame = {
    /** Front of the queue first. */
    queue: Item[];
    /** Values that have left, in the order they left. */
    output: Item[];
    phase: Phase;
    value: number | null;
};

const GAP = 1.25;
const OUTPUT_X = -2.2;

function makeFrames({ operations }: Input): Frame[] {
    const queue: Item[] = [];
    const output: Item[] = [];
    const frames: Frame[] = [];
    const add = (phase: Phase, value: number | null) =>
        frames.push({ queue: [...queue], output: [...output], phase, value });

    add("start", null);
    operations.forEach((operation, id) => {
        if (operation.kind === "enqueue") {
            queue.push({ id, value: operation.value });
            add("enqueue", operation.value);
            return;
        }
        const front = queue[0];
        if (!front) {
            add("empty", null);
            return;
        }
        if (operation.kind === "front") {
            add("front", front.value);
            return;
        }
        queue.shift();
        output.push(front);
        add("dequeue", front.value);
    });
    return frames;
}

function operationText(frame: Frame): string {
    if (frame.phase === "enqueue") return `enqueue(${frame.value})`;
    if (frame.phase === "front") return `front() → ${frame.value}`;
    if (frame.phase === "dequeue") return `dequeue() → ${frame.value}`;
    if (frame.phase === "empty") return "dequeue() on an empty queue";
    return "an empty queue";
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const last = frame.queue.length - 1;
    return (
        <Stage label="A queue of values" caption="join at the rear, leave from the front">
            {frame.queue.map((item, position) => {
                let tone: BlockTone = "plain";
                if (position === 0) tone = frame.phase === "front" ? "hot" : "tint";
                if (position === last && frame.phase === "enqueue") tone = "hot";
                return (
                    <Block
                        key={item.id}
                        x={position * GAP}
                        y={0}
                        h={0.9}
                        label={item.value}
                        tone={tone}
                    />
                );
            })}
            {frame.output.map((item, order) => {
                const isNewest = frame.phase === "dequeue" && order === frame.output.length - 1;
                return (
                    <Block
                        key={item.id}
                        x={OUTPUT_X}
                        y={-1.4 * (frame.output.length - 1 - order)}
                        z={isNewest ? 0.4 : 0}
                        h={0.9}
                        label={item.value}
                        tone={isNewest ? "good" : "faded"}
                    />
                );
            })}
            {frame.output.length > 0 ? (
                <FloorText at={[OUTPUT_X + 0.5, 1.7, 0]} text="OUT" size={12} />
            ) : null}
            {frame.queue.length > 0 ? (
                <>
                    <Tag at={[0.5, 1, 0]} text="front" offset={[-30, 50]} />
                    <Tag at={[last * GAP + 0.5, 1, 0]} text="rear" offset={[30, 50]} />
                </>
            ) : null}
            <Tag
                at={[Math.max(last, 0) * GAP * 0.5 + 0.5, 0.5, 0.9]}
                text={operationText(frame)}
                offset={[0, -90]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="In and out"
                badge={`size ${frame.queue.length}`}
                isHighlighted={panel === "queue"}
            >
                <CellRow
                    label="Front to rear"
                    cells={frame.queue.map((item, position) => ({
                        label: item.value,
                        state: position === 0 ? "hot" : "live",
                    }))}
                    emptyLabel="empty"
                />
                <p className="muted" style={{ marginTop: 8 }}>
                    Front → rear. Left so far:{" "}
                    {frame.output.map(item => item.value).join(", ") || "none"}.
                </p>
            </SidePanel>
            <SidePanel title="Operations" isHighlighted={panel === "cost"}>
                <StatRow
                    label="enqueue(x)"
                    hint="join at the rear"
                    value="O(1)"
                    isActive={frame.phase === "enqueue"}
                />
                <StatRow
                    label="front()"
                    hint="read the front"
                    value="O(1)"
                    isActive={frame.phase === "front"}
                />
                <StatRow
                    label="dequeue()"
                    hint="remove the front"
                    value="O(1)"
                    isActive={frame.phase === "dequeue"}
                />
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    enqueue: [2, 3],
    front: [4, 5],
    dequeue: [6, 8],
    empty: [6, 7],
};

const DEFAULT_INPUT: Input = {
    operations: [
        { kind: "enqueue", value: 10 },
        { kind: "enqueue", value: 20 },
        { kind: "enqueue", value: 30 },
        { kind: "enqueue", value: 40 },
        { kind: "front" },
        { kind: "dequeue" },
        { kind: "dequeue" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "queues");

export const queues: Lesson<Input, Frame> = {
    id: "queues",
    pseudocode: [
        "queue = empty line",
        "enqueue(x):",
        "    add x at the rear",
        "front():",
        "    return the item at the front",
        "dequeue():",
        "    if queue is empty: error",
        "    remove and return the front item",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "What is a queue?",
            short: "Queue",
            kind: "concept",
            frame: at(frame => frame.phase === "enqueue" && frame.value === 30),
            body: (
                <p>
                    A <strong>queue</strong> is a line. New items join at the <strong>rear</strong>,
                    and items leave from the <strong>front</strong>. Nobody jumps ahead.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A line at a ticket desk, or documents waiting for a printer.",
                tone: "idea",
            },
        },
        {
            title: "Enqueue",
            short: "Enqueue",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "enqueue" && frame.value === 40),
            panel: "queue",
            body: (
                <p>
                    <code>enqueue(40)</code> adds 40 behind 30. It is now the rear, and it will wait
                    for everyone in front of it.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(1): the item just joins the end.",
                tone: "scale",
            },
        },
        {
            title: "Front",
            short: "Front",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "front"),
            body: (
                <p>
                    <code>front()</code> (or peek) shows who is next, 10, without removing it.
                </p>
            ),
            note: { label: "COST", text: "O(1): the front is always known.", tone: "scale" },
        },
        {
            title: "Dequeue",
            short: "Dequeue",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "dequeue"),
            body: (
                <p>
                    <code>dequeue()</code> removes the front and returns it: 10 leaves, and 20 is
                    now at the front.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: "On a plain array, removing the first item shifts all the others: O(n). Use a linked list or a circular buffer.",
                tone: "warn",
            },
        },
        {
            title: "First in, first out",
            short: "FIFO",
            kind: "idea",
            frame: TOUR.length - 1,
            panel: "queue",
            body: (
                <p>
                    The next dequeue returns 20. Items leave in exactly the order they arrived. This
                    is <strong>FIFO</strong>: first in, first out.
                </p>
            ),
            note: { label: "NOTICE", text: "A stack reverses the order. A queue keeps it." },
        },
        {
            title: "Where you meet them",
            short: "In practice",
            kind: "concept",
            badge: "In practice",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    Print jobs, messages between programs, and tasks waiting for a processor all
                    wait in queues. Breadth-first search uses one to visit nodes level by level.
                </p>
            ),
            note: {
                label: "BY THE WAY",
                text: "A queue is the fair choice whenever order of arrival should decide.",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
