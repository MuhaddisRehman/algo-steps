import type { Lesson, SimulationProps } from "./types";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { slotX } from "../components/iso/layout";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";
import { FloorArrow } from "../components/iso/floor-arrow";

type Instruction =
    | { kind: "store"; name: string; slot: number; value: number }
    | { kind: "point"; name: string; slot: number; target: string }
    | { kind: "read"; pointer: string }
    | { kind: "write"; pointer: string; value: number }
    | { kind: "copy"; name: string; slot: number; source: string }
    | { kind: "clear"; name: string };

type Input = { base: number; size: number; program: Instruction[] };

type Phase = "start" | Instruction["kind"];

type MemoryCell = { name: string; value: number | null; isPointer: boolean };

type Frame = {
    cells: (MemoryCell | null)[];
    phase: Phase;
    /** Cell written or read through on this step. */
    focus: number | null;
    /** Cell the focused pointer leads to. */
    target: number | null;
    /** Value read through a pointer. */
    read: number | null;
};

const GAP = 1.2;

function makeFrames({ base, size, program }: Input): Frame[] {
    const cells: (MemoryCell | null)[] = Array.from({ length: size }, () => null);
    const slotOf = new Map<string, number>();
    const frames: Frame[] = [];
    const add = (
        phase: Phase,
        focus: number | null,
        target: number | null,
        read = null as number | null
    ) =>
        frames.push({
            cells: cells.map(cell => (cell ? { ...cell } : null)),
            phase,
            focus,
            target,
            read,
        });
    const targetOf = (slot: number) => {
        const address = cells[slot]?.value;
        return address === null || address === undefined ? null : address - base;
    };

    add("start", null, null);
    for (const instruction of program) {
        if (instruction.kind === "store") {
            const { name, slot, value } = instruction;
            slotOf.set(name, slot);
            cells[slot] = { name, value, isPointer: false };
            add("store", slot, null);
        } else if (instruction.kind === "point" || instruction.kind === "copy") {
            const { name, slot } = instruction;
            const value =
                instruction.kind === "point"
                    ? base + (slotOf.get(instruction.target) ?? 0)
                    : (cells[slotOf.get(instruction.source) ?? 0]?.value ?? null);
            slotOf.set(name, slot);
            cells[slot] = { name, value, isPointer: true };
            add(instruction.kind, slot, targetOf(slot));
        } else if (instruction.kind === "read" || instruction.kind === "write") {
            const slot = slotOf.get(instruction.pointer) ?? 0;
            const target = targetOf(slot);
            const cell = target === null ? null : cells[target];
            if (instruction.kind === "write" && cell) cell.value = instruction.value;
            add(instruction.kind, slot, target, cell?.value ?? null);
        } else {
            const slot = slotOf.get(instruction.name) ?? 0;
            const cell = cells[slot];
            if (cell) cell.value = null;
            add("clear", slot, null);
        }
    }
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const centre = (slot: number) => slotX(slot, GAP) + 0.5;
    const pointers = frame.cells
        .map((cell, slot) => ({ cell, slot }))
        .filter(({ cell }) => cell?.isPointer);
    const cells: RowCell[] = frame.cells.map((cell, slot) => {
        if (!cell) return { label: "", tone: "ghost" };
        let tone: RowCell["tone"] = cell.isPointer ? "tint" : "plain";
        if (slot === frame.target) tone = frame.phase === "read" ? "good" : "dark";
        if (slot === frame.focus) tone = "hot";
        if (slot === frame.target && frame.phase === "write") tone = "hot";
        return {
            label: cell.value === null ? "null" : cell.value,
            tone,
            isLifted: slot === frame.focus || (slot === frame.target && frame.phase === "write"),
        };
    });

    return (
        <Stage label="Memory as a row of numbered cells" caption="every cell has an address">
            <BlockRow cells={cells} gap={GAP} showIndexes={false} />
            {frame.cells.map((_, slot) => (
                <FloorText
                    key={`address-${slot}`}
                    at={[centre(slot), SHELF.front, SHELF.height / 2]}
                    text={String(input.base + slot)}
                    face="left"
                    size={12}
                    tone="light"
                />
            ))}
            {frame.cells.map((cell, slot) =>
                cell ? (
                    <FloorText
                        key={`name-${cell.name}`}
                        at={[centre(slot), SHELF.front + 0.5, 0]}
                        text={cell.name}
                        size={16}
                        isAccent={slot === frame.focus}
                    />
                ) : null
            )}
            {pointers.map(({ cell, slot }, lane) => {
                if (!cell || cell.value === null) return null;
                const target = cell.value - input.base;
                const y = SHELF.front + 1.2 + lane * 0.6;
                return (
                    <FloorArrow
                        key={`arrow-${cell.name}`}
                        from={[centre(slot), y, 0]}
                        to={[centre(target) + 0.25, y, 0]}
                        isActive={slot === frame.focus}
                    />
                );
            })}
            {(frame.phase === "read" || frame.phase === "write") && frame.target !== null ? (
                <Tag
                    at={[centre(frame.target), 0.5, SHELF.height + 1.9]}
                    text={`*${frame.cells[frame.focus ?? 0]?.name} = ${frame.read}`}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const named = frame.cells
        .map((cell, slot) => ({ cell, slot }))
        .filter(({ cell }) => cell !== null);
    return (
        <SidePanel title="Who holds what" isHighlighted={panel === "holders"}>
            {named.length === 0 ? <p className="muted">No variables yet.</p> : null}
            {named.map(({ cell, slot }) => {
                if (!cell) return null;
                let value = cell.value === null ? "null" : String(cell.value);
                if (cell.isPointer && cell.value !== null) value = `→ ${cell.value}`;
                return (
                    <StatRow
                        key={cell.name}
                        label={cell.name}
                        hint={`cell ${input.base + slot}`}
                        value={value}
                        isActive={slot === frame.focus || slot === frame.target}
                        tickOn={value}
                    />
                );
            })}
            <p className="muted">A pointer's value is just another cell's address.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    store: [1],
    point: [2],
    read: [3],
    write: [4],
    copy: [5],
    clear: [6, 7],
};

const DEFAULT_INPUT: Input = {
    base: 100,
    size: 7,
    program: [
        { kind: "store", name: "x", slot: 2, value: 42 },
        { kind: "point", name: "p", slot: 4, target: "x" },
        { kind: "read", pointer: "p" },
        { kind: "write", pointer: "p", value: 7 },
        { kind: "copy", name: "q", slot: 5, source: "p" },
        { kind: "clear", name: "p" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "memory");

export const memory: Lesson<Input, Frame> = {
    id: "memory",
    pseudocode: [
        "x = 42",
        "p = address_of(x)",
        "print(*p)",
        "*p = 7",
        "q = p",
        "p = null",
        "print(*p)    # error: no cell",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Numbered cells",
            short: "Cells",
            kind: "concept",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    Memory is one long row of small cells. Each cell holds one value and has a
                    number, its <strong>address</strong>. Here the cells are numbered 100 to 106.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A street of houses: the house is the cell, the house number is the address.",
                tone: "idea",
            },
        },
        {
            title: "A variable is a named cell",
            short: "Store",
            kind: "step",
            badge: "Store",
            frame: at(frame => frame.phase === "store"),
            panel: "holders",
            body: (
                <p>
                    Writing <code>x = 42</code> picks a free cell, 102, and puts 42 in it. The name{" "}
                    <code>x</code> is only a label we use for address 102.
                </p>
            ),
            note: {
                label: "NOTICE",
                text: "The computer never sees the name x, only the address.",
            },
        },
        {
            title: "A pointer holds an address",
            short: "Point",
            kind: "step",
            badge: "Point",
            frame: at(frame => frame.phase === "point"),
            body: (
                <p>
                    <code>p</code> is a variable too, in cell 104. Its value is <strong>102</strong>
                    : not a number to add up, but the address of <code>x</code>.
                </p>
            ),
            note: { label: "READ IT AS", text: "“p points to x” means “p holds x's address”." },
        },
        {
            title: "Follow the pointer",
            short: "Read",
            kind: "step",
            badge: "Read",
            frame: at(frame => frame.phase === "read"),
            body: (
                <p>
                    <code>*p</code> means: read p, go to that address, and read what is there. p
                    holds 102, cell 102 holds 42, so <code>*p</code> is 42.
                </p>
            ),
            note: {
                label: "COST",
                text: "One extra hop. Jumping to an address is O(1).",
                tone: "scale",
            },
        },
        {
            title: "Write through it",
            short: "Write",
            kind: "step",
            badge: "Write",
            frame: at(frame => frame.phase === "write"),
            body: (
                <p>
                    <code>*p = 7</code> follows p to cell 102 and writes 7 there. We never touched{" "}
                    <code>x</code> by name, yet <code>x</code> is now 7.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: "Code holding a pointer can change your data behind your back.",
                tone: "warn",
            },
        },
        {
            title: "Two pointers, one cell",
            short: "Copy",
            kind: "step",
            badge: "Copy",
            frame: at(frame => frame.phase === "copy"),
            body: (
                <p>
                    <code>q = p</code> copies the address, not the value behind it. Now p and q both
                    lead to cell 102. A change made through one shows up through the other.
                </p>
            ),
        },
        {
            title: "Pointing at nothing",
            short: "Null",
            kind: "warning",
            badge: "Null",
            frame: at(frame => frame.phase === "clear"),
            body: (
                <p>
                    <code>p = null</code> stores a special value meaning “no cell”. It is how a list
                    marks its end or a tree marks a missing child.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: "Following a null pointer crashes. Check for null before you use *p.",
                tone: "warn",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
