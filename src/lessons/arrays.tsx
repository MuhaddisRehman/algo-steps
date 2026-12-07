import type { Lesson, SimulationProps } from "./types";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { slotX } from "../components/iso/layout";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = {
    capacity: number;
    values: number[];
    read: number;
    insert: { index: number; value: number };
    remove: number;
    append: number[];
};

type Phase =
    "start" | "read" | "shift-right" | "insert" | "shift-left" | "removed" | "append" | "full";

type Frame = {
    cells: (number | null)[];
    phase: Phase;
    focus: number | null;
    /** Values moved by the current insert or remove. */
    moves: number;
};

const GAP = 1.2;

function makeFrames({ capacity, values, read, insert, remove, append }: Input): Frame[] {
    const cells: (number | null)[] = Array.from(
        { length: capacity },
        (_, index) => values[index] ?? null
    );
    let size = values.length;
    let moves = 0;
    const frames: Frame[] = [];
    const add = (phase: Phase, focus: number | null) =>
        frames.push({ cells: [...cells], phase, focus, moves });

    add("start", null);
    add("read", read);
    // insert: open a gap by moving every later value one slot right, last one first
    for (let index = size; index > insert.index; index -= 1) {
        cells[index] = cells[index - 1];
        cells[index - 1] = null;
        moves += 1;
        add("shift-right", index);
    }
    cells[insert.index] = insert.value;
    size += 1;
    add("insert", insert.index);
    // remove: close the gap by moving every later value one slot left
    moves = 0;
    cells[remove] = null;
    for (let index = remove; index < size - 1; index += 1) {
        cells[index] = cells[index + 1];
        cells[index + 1] = null;
        moves += 1;
        add("shift-left", index);
    }
    size -= 1;
    add("removed", remove);
    moves = 0;
    for (const value of append) {
        if (size === capacity) {
            add("full", null);
            break;
        }
        cells[size] = value;
        size += 1;
        add("append", size - 1);
    }
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const used = frame.cells.filter(value => value !== null).length;
    const cells: RowCell[] = frame.cells.map((value, index) => {
        if (value === null) return { label: "", tone: "ghost", key: `empty-${index}` };
        const isFocus = index === frame.focus;
        let tone: RowCell["tone"] = "plain";
        if (isFocus) tone = frame.phase === "read" ? "good" : "hot";
        if (isFocus && frame.phase.startsWith("shift")) tone = "tint";
        return { label: value, tone, key: value, isLifted: isFocus && frame.phase !== "removed" };
    });
    const focusX = slotX(frame.focus ?? 0, GAP) + 0.5;
    const top: [number, number, number] = [focusX, 0.5, SHELF.height + 1.9];

    return (
        <Stage
            label="An array of numbered slots"
            caption={`${used} of ${input.capacity} slots used`}
        >
            <BlockRow cells={cells} gap={GAP} />
            {frame.phase === "read" ? (
                <Tag
                    at={top}
                    text={`a[${frame.focus}] = ${frame.cells[frame.focus ?? 0]}`}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
            {frame.phase === "insert" || frame.phase === "append" ? (
                <Tag
                    at={top}
                    text={`write ${frame.cells[frame.focus ?? 0]}`}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
            {frame.phase === "removed" ? (
                <Tag
                    at={top}
                    text={`gap closed: ${frame.moves} moves`}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
            {frame.phase === "full" ? (
                <Tag
                    at={[slotX(input.capacity - 1, GAP) + 1, 0.5, SHELF.height + 1]}
                    text="full"
                    offset={[50, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const rows: [string, string, string, Phase[]][] = [
        ["Read a[i]", "one jump", "O(1)", ["read"]],
        ["Insert in the middle", "shift the rest right", "O(n)", ["shift-right", "insert"]],
        ["Remove from the middle", "shift the rest left", "O(n)", ["shift-left", "removed"]],
        ["Append at the end", "while there is room", "O(1)", ["append", "full"]],
    ];
    return (
        <SidePanel title="What it costs" isHighlighted={panel === "cost"}>
            {rows.map(([name, detail, cost, phases]) => (
                <StatRow
                    key={name}
                    label={name}
                    hint={detail}
                    value={cost}
                    isActive={phases.includes(frame.phase)}
                />
            ))}
            {frame.moves > 0 ? (
                <StatRow label="Moves so far" value={frame.moves} tickOn={frame.moves} />
            ) : null}
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    read: [1],
    "shift-right": [3, 4],
    insert: [5],
    "shift-left": [7, 8],
    removed: [6],
    append: [9],
    full: [9],
};

const DEFAULT_INPUT: Input = {
    capacity: 8,
    values: [12, 19, 25, 31, 15, 40, 52],
    read: 3,
    insert: { index: 2, value: 22 },
    remove: 4,
    append: [60, 70],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "arrays");

export const arrays: Lesson<Input, Frame> = {
    id: "arrays",
    pseudocode: [
        "read(a, i): return a[i]",
        "insert(a, i, value):",
        "    for j from n down to i + 1:",
        "        a[j] = a[j - 1]",
        "    a[i] = value",
        "remove(a, i):",
        "    for j from i to n - 2:",
        "        a[j] = a[j + 1]",
        "append(a, value): a[n] = value",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Cells in a row",
            short: "The row",
            kind: "concept",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    An <strong>array</strong> is a block of equal-sized slots, side by side in
                    memory, numbered from 0. This one has room for 8 numbers and holds 7.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A row of lockers: same size, numbered in order, no gaps between them.",
                tone: "idea",
            },
        },
        {
            title: "Jump straight there",
            short: "Read",
            kind: "step",
            badge: "Read",
            frame: at(frame => frame.phase === "read"),
            panel: "cost",
            body: (
                <p>
                    Slot 3 starts at <code>start + 3 × slot size</code>. One multiply and one add
                    find any slot, so reading <code>a[3]</code> never has to look at the others.
                </p>
            ),
            note: {
                label: "COST",
                text: "Reading by index is O(1), however long the array.",
                tone: "scale",
            },
        },
        {
            title: "Insert in the middle",
            short: "Insert",
            kind: "step",
            badge: "Insert",
            frame: at(frame => frame.phase === "insert"),
            body: (
                <p>
                    To put 22 at slot 2, every value from slot 2 onward moves one slot right,
                    starting from the end. Five moves before 22 can go in.
                </p>
            ),
            note: { label: "COST", text: "Up to n moves: O(n).", tone: "scale" },
        },
        {
            title: "Remove from the middle",
            short: "Remove",
            kind: "step",
            badge: "Remove",
            frame: at(frame => frame.phase === "removed"),
            body: (
                <p>
                    Taking out the value at slot 4 leaves a hole. The values after it each move one
                    slot left to close it, so the row stays without gaps.
                </p>
            ),
            note: { label: "COST", text: "Again up to n moves: O(n).", tone: "scale" },
        },
        {
            title: "Add at the end",
            short: "Append",
            kind: "step",
            badge: "Append",
            frame: at(frame => frame.phase === "append"),
            body: (
                <p>
                    The free slot is right after the last value. Writing 60 there moves nothing
                    else.
                </p>
            ),
            note: { label: "COST", text: "O(1), as long as there is a free slot.", tone: "scale" },
        },
        {
            title: "When it is full",
            short: "Full",
            kind: "warning",
            badge: "Limit",
            frame: TOUR.length - 1,
            body: (
                <p>
                    All 8 slots are used, and 70 has nowhere to go. The array cannot just grow: the
                    memory right after it may belong to something else.
                </p>
            ),
            note: {
                label: "RULE OF THUMB",
                text: "Arrays are great for reading by index and adding at the end. Edits in the middle are slow.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
