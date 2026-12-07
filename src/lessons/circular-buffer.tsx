import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { slotX } from "../components/iso/layout";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { capacity: number; operations: string[] };

type Phase = "start" | "enqueue" | "dequeue" | "full";

type Frame = {
    slots: (string | null)[];
    head: number;
    tail: number;
    count: number;
    phase: Phase;
    /** Slot written or read by this operation. */
    slot: number | null;
    value: string | null;
    /** True when the pointer that just moved went from the last slot back to 0. */
    hasWrapped: boolean;
};

const GAP = 1.2;

/** Each operation is a letter to enqueue, or "-" to dequeue. */
function makeFrames({ capacity, operations }: Input): Frame[] {
    const slots: (string | null)[] = Array.from({ length: capacity }, () => null);
    let head = 0;
    let tail = 0;
    let count = 0;
    const frames: Frame[] = [];
    const add = (phase: Phase, slot: number | null, value: string | null, hasWrapped = false) =>
        frames.push({ slots: [...slots], head, tail, count, phase, slot, value, hasWrapped });

    add("start", null, null);
    for (const operation of operations) {
        if (operation !== "-") {
            if (count === capacity) {
                add("full", null, operation);
                continue;
            }
            const slot = tail;
            slots[slot] = operation;
            tail = (tail + 1) % capacity;
            count += 1;
            add("enqueue", slot, operation, tail === 0);
        } else if (count > 0) {
            const slot = head;
            const value = slots[slot];
            slots[slot] = null;
            head = (head + 1) % capacity;
            count -= 1;
            add("dequeue", slot, value, head === 0);
        }
    }
    return frames;
}

function operationText(frame: Frame, capacity: number): string {
    if (frame.phase === "enqueue")
        return frame.hasWrapped
            ? `write ${frame.value} at ${frame.slot}, tail wraps to 0`
            : `write ${frame.value} at slot ${frame.slot}`;
    if (frame.phase === "dequeue") return `read ${frame.value} from slot ${frame.slot}`;
    if (frame.phase === "full") return `full: ${capacity} of ${capacity}`;
    return "head = tail = 0, empty";
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const cells: RowCell[] = frame.slots.map((value, slot) => {
        let tone: BlockTone = value === null ? "ghost" : "plain";
        if (slot === frame.slot) tone = frame.phase === "enqueue" ? "hot" : "good";
        return {
            label: value ?? "",
            tone,
            isLifted: frame.phase === "dequeue" && slot === frame.slot,
        };
    });
    const isSamePlace = frame.head === frame.tail;
    return (
        <Stage label="A circular buffer" caption={`index = (index + 1) mod ${input.capacity}`}>
            <BlockRow cells={cells} gap={GAP} />
            <Tag
                at={[slotX(frame.head, GAP) + 0.5, SHELF.front, 0]}
                text="head"
                offset={[isSamePlace ? -34 : 0, 50]}
            />
            <Tag
                at={[slotX(frame.tail, GAP) + 0.5, SHELF.front, 0]}
                text="tail"
                offset={[isSamePlace ? 34 : 0, isSamePlace ? 50 : 92]}
            />
            <Tag
                at={[slotX(frame.slot ?? 0, GAP) + 0.5, 0.5, SHELF.height + 1]}
                text={operationText(frame, input.capacity)}
                offset={[0, -100]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="The buffer"
            badge={`${frame.count} / ${input.capacity}`}
            isHighlighted={panel === "buffer"}
        >
            <CellRow
                label="Slots"
                cells={frame.slots.map((value, slot) => {
                    let state: CellState | null = value === null ? "dead" : "live";
                    if (slot === frame.slot) state = "hot";
                    return { label: value ?? "·", state };
                })}
            />
            <StatRow label="head" hint="next to read" value={frame.head} tickOn={frame.head} />
            <StatRow label="tail" hint="next to write" value={frame.tail} tickOn={frame.tail} />
            <StatRow label="count" value={frame.count} isActive />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    enqueue: [3, 4, 5, 6],
    full: [2, 3],
    dequeue: [7, 8, 9, 10],
};

const DEFAULT_INPUT: Input = {
    capacity: 6,
    operations: ["A", "B", "C", "D", "-", "-", "E", "F", "G", "-"],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "circular-buffer");

export const circularBuffer: Lesson<Input, Frame> = {
    id: "circular-buffer",
    pseudocode: [
        "slots = array of size capacity; head = tail = count = 0",
        "enqueue(x):",
        "    if count == capacity: full",
        "    slots[tail] = x",
        "    tail = (tail + 1) mod capacity",
        "    count = count + 1",
        "dequeue():",
        "    x = slots[head]",
        "    head = (head + 1) mod capacity",
        "    count = count - 1; return x",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A queue in an array",
            short: "The problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    A queue in a plain array has a problem: removing from the front leaves a hole,
                    and shifting everything left costs O(n). Instead, keep the items still and move
                    two indexes: <code>head</code> and <code>tail</code>.
                </p>
            ),
        },
        {
            title: "Enqueue: write at tail",
            short: "Enqueue",
            kind: "step",
            badge: "Enqueue",
            frame: at(frame => frame.phase === "enqueue" && frame.value === "D"),
            panel: "buffer",
            body: (
                <p>
                    Each enqueue writes into the slot at <code>tail</code>, then moves{" "}
                    <code>tail</code> one to the right. A, B, C and D fill slots 0 to 3.
                </p>
            ),
        },
        {
            title: "Dequeue: read at head",
            short: "Dequeue",
            kind: "step",
            badge: "Dequeue",
            frame: at(frame => frame.phase === "dequeue" && frame.value === "B"),
            body: (
                <p>
                    Each dequeue reads the slot at <code>head</code> and moves <code>head</code>{" "}
                    right. A and B are gone, nothing shifted, and slots 0 and 1 are free again.
                </p>
            ),
        },
        {
            title: "Off the end, back to the start",
            short: "Wrap",
            kind: "step",
            badge: "Wrap",
            frame: at(frame => frame.phase === "enqueue" && frame.hasWrapped),
            body: (
                <p>
                    E and F fill slots 4 and 5. Slot 5 is the last one, so <code>tail</code> does
                    not fall off the end: <strong>mod 6</strong> sends it back to slot 0.
                </p>
            ),
        },
        {
            title: "Reusing the space",
            short: "Reuse",
            kind: "step",
            badge: "Wrap",
            frame: at(frame => frame.phase === "enqueue" && frame.value === "G"),
            body: (
                <p>
                    G is written into slot 0, the space A used to hold. The queue now runs from slot
                    2 round to slot 0. Order is still kept: C, D, E, F, G.
                </p>
            ),
        },
        {
            title: "Round and round",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "buffer",
            body: (
                <p>
                    Dequeue reads C and <code>head</code> moves on. Both indexes chase each other
                    round the ring. A <code>count</code> tells full apart from empty, since head
                    equals tail in both.
                </p>
            ),
            note: {
                label: "COST",
                text: "Enqueue and dequeue are O(1), and memory stays fixed at the capacity.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
