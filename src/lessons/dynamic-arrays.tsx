import type { ReactNode } from "react";
import type { Lesson, SimulationProps } from "./types";
import type { RowCell } from "../components/iso/block-row";

import { project } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { slotX } from "../components/iso/layout";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { capacity: number; values: number[] };

type Phase = "start" | "append" | "no-room" | "allocate" | "copy" | "swap" | "done";

type Frame = {
    cells: (number | null)[];
    /** The bigger array while it is being filled, or null. */
    next: (number | null)[] | null;
    phase: Phase;
    size: number;
    focus: number | null;
    /** Value waiting to be appended. */
    pending: number | null;
    copies: number;
    appends: number;
};

const GAP = 1.2;
const NEXT_ROW_Y = 3.6;

function makeFrames({ capacity, values }: Input): Frame[] {
    let cells: (number | null)[] = Array.from({ length: capacity }, () => null);
    let next: (number | null)[] | null = null;
    let size = 0;
    let copies = 0;
    let appends = 0;
    const frames: Frame[] = [];
    const add = (phase: Phase, focus: number | null, pending: number | null = null) =>
        frames.push({
            cells: [...cells],
            next: next ? [...next] : null,
            phase,
            size,
            focus,
            pending,
            copies,
            appends,
        });

    add("start", null);
    for (const value of values) {
        let hasGrown = false;
        if (size === cells.length) {
            add("no-room", null, value);
            next = Array.from({ length: cells.length * 2 }, () => null);
            add("allocate", null, value);
            for (let index = 0; index < size; index += 1) {
                next[index] = cells[index];
                copies += 1;
                add("copy", index, value);
            }
            cells = next;
            next = null;
            hasGrown = true;
        }
        cells[size] = value;
        size += 1;
        appends += 1;
        add(hasGrown ? "swap" : "append", size - 1);
    }
    add("done", null);
    return frames;
}

function rowCells(cells: (number | null)[], focus: number | null, isHot: boolean): RowCell[] {
    return cells.map((value, index) =>
        value === null
            ? { label: "", tone: "ghost", key: `empty-${index}` }
            : { label: value, key: value, tone: index === focus && isHot ? "hot" : "plain" }
    );
}

function Shifted({ y, children }: { y: number; children: ReactNode }) {
    const [x, shiftY] = project(0, y, 0);
    return <g style={{ transform: `translate(${x}px, ${shiftY}px)` }}>{children}</g>;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const isCopying = frame.next !== null;
    const end = slotX(frame.cells.length, GAP);

    return (
        <Stage
            label="A dynamic array growing by doubling"
            caption={`size ${frame.size}, capacity ${frame.cells.length}`}
        >
            <g style={{ opacity: isCopying ? 0.55 : 1 }}>
                <BlockRow cells={rowCells(frame.cells, frame.focus, !isCopying)} gap={GAP} />
            </g>
            <FloorText at={[end + 0.9, 0.5, 0]} text={`capacity ${frame.cells.length}`} size={13} />
            {frame.next ? (
                <Shifted y={NEXT_ROW_Y}>
                    <BlockRow cells={rowCells(frame.next, frame.focus, true)} gap={GAP} />
                    <FloorText
                        at={[slotX(frame.next.length, GAP) + 0.9, 0.5, 0]}
                        text={`capacity ${frame.next.length}`}
                        size={13}
                    />
                </Shifted>
            ) : null}
            {frame.pending !== null ? (
                <Block
                    x={end + 0.6}
                    y={-1.6}
                    z={SHELF.height + 0.6}
                    label={frame.pending}
                    tone="hot"
                />
            ) : null}
            {frame.phase === "no-room" ? (
                <Tag
                    at={[end + 1.1, -1.1, SHELF.height + 1.6]}
                    text={`no room for ${frame.pending}`}
                    offset={[40, -50]}
                    isAccent
                />
            ) : null}
            {frame.phase === "allocate" ? (
                <Tag
                    at={[0.5, NEXT_ROW_Y + 0.5, SHELF.height + 1]}
                    text="new array, twice as big"
                    offset={[-60, 60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const average = frame.appends === 0 ? 0 : (frame.appends + frame.copies) / frame.appends;
    return (
        <SidePanel title="Size and capacity" isHighlighted={panel === "size"}>
            <StatRow label="Size" hint="values stored" value={frame.size} tickOn={frame.size} />
            <StatRow
                label="Capacity"
                hint="slots reserved"
                value={
                    frame.next ? `${frame.cells.length} → ${frame.next.length}` : frame.cells.length
                }
                isActive={frame.next !== null}
            />
            <StatRow
                label="Values copied"
                value={frame.copies}
                tickOn={frame.copies}
                isActive={frame.phase === "copy"}
            />
            <StatRow label="Writes per append" hint="on average" value={average.toFixed(2)} />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    append: [5, 6],
    "no-room": [2],
    allocate: [3],
    copy: [3],
    swap: [4, 5, 6],
    done: [],
};

const DEFAULT_INPUT: Input = { capacity: 3, values: [5, 8, 13, 21, 34, 55] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "dynamic-arrays");

export const dynamicArrays: Lesson<Input, Frame> = {
    id: "dynamic-arrays",
    pseudocode: [
        "append(value):",
        "    if size == capacity:",
        "        bigger = new array(2 × capacity), copy all",
        "        array = bigger",
        "    array[size] = value",
        "    size = size + 1",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A fixed number of cells",
            short: "Fixed",
            kind: "concept",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    A plain array is given its size when it is made. This one has room for 3 values.
                    Its <strong>capacity</strong> is 3 and its <strong>size</strong>, the number of
                    values in it, is 0.
                </p>
            ),
            note: {
                label: "THE QUESTION",
                text: "How do we keep appending without knowing the final size?",
            },
        },
        {
            title: "Append, while there is room",
            short: "Append",
            kind: "step",
            badge: "Append",
            frame: at(frame => frame.phase === "append" && frame.size === 3),
            panel: "size",
            body: (
                <p>5, 8 and 13 each go into the next free slot. One write each, nothing moves.</p>
            ),
        },
        {
            title: "No room",
            short: "Full",
            kind: "problem",
            frame: at(frame => frame.phase === "no-room"),
            body: (
                <p>
                    Size has reached capacity, and 21 is waiting. The cells after the array may
                    already be in use, so it cannot simply grow where it stands.
                </p>
            ),
        },
        {
            title: "Make a bigger one",
            short: "Allocate",
            kind: "step",
            badge: "Grow",
            frame: at(frame => frame.phase === "allocate"),
            body: (
                <p>
                    Ask for a new block somewhere else with <strong>twice</strong> the capacity: 6
                    slots.
                </p>
            ),
            note: {
                label: "WHY DOUBLE",
                text: "Growing by a fixed few slots means copying again soon. Doubling makes each copy pay for many appends.",
            },
        },
        {
            title: "Move everything across",
            short: "Copy",
            kind: "step",
            badge: "Grow",
            frame: at(frame => frame.phase === "copy" && frame.focus === 2),
            body: <p>Copy the 3 old values into the new array, one by one, in the same order.</p>,
            note: {
                label: "COST",
                text: "This append costs n copies: O(n), but only once in a while.",
                tone: "scale",
            },
        },
        {
            title: "Swap, then append",
            short: "Swap",
            kind: "step",
            badge: "Append",
            frame: at(frame => frame.phase === "swap"),
            body: (
                <p>
                    The new array takes the old one's place and the old block is freed. Now 21 fits
                    in slot 3.
                </p>
            ),
        },
        {
            title: "Cheap again",
            short: "Amortised",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "size",
            body: (
                <p>
                    34 and 55 slot straight in. Spread over all six appends, the copies add less
                    than one write per append, so append is <strong>O(1) amortised</strong>.
                </p>
            ),
            note: {
                label: "IN REAL LIFE",
                text: "Python lists, Java ArrayList and C++ vector all grow this way.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
