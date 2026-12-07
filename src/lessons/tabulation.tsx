import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { slotX } from "../components/iso/layout";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { BlockRow } from "../components/iso/block-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { n: number };

type Phase = "start" | "base" | "fill" | "answer" | "trim";

type Frame = {
    table: (number | null)[];
    phase: Phase;
    /** Cell just written. */
    current: number | null;
};

const GAP = 1.2;

function makeFrames({ n }: Input): Frame[] {
    const table: (number | null)[] = Array.from({ length: n + 1 }, () => null);
    const frames: Frame[] = [];
    const push = (phase: Phase, current: number | null = null) =>
        frames.push({ table: [...table], phase, current });

    push("start");
    table[0] = 0;
    table[1] = 1;
    push("base", 1);
    for (let index = 2; index <= n; index += 1) {
        table[index] = (table[index - 1] as number) + (table[index - 2] as number);
        push("fill", index);
    }
    push("answer", n);
    push("trim", n);
    return frames;
}

const heightOf = (value: number) => 0.5 + value * 0.2;

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { current } = frame;
    const isReading = (index: number) =>
        frame.phase === "fill" &&
        current !== null &&
        (index === current - 1 || index === current - 2);
    const cells: RowCell[] = frame.table.map((value, index) => {
        if (value === null) return { label: "?", tone: "ghost", h: 0.3 };
        let tone: RowCell["tone"] = "plain";
        if (isReading(index)) tone = "tint";
        if (index === current)
            tone = frame.phase === "answer" || frame.phase === "trim" ? "good" : "hot";
        if (frame.phase === "base") tone = "hot";
        if (frame.phase === "trim" && index < input.n - 1) tone = "faded";
        if (frame.phase === "trim" && index === input.n - 1) tone = "tint";
        return { label: value, tone, h: heightOf(value) };
    });
    let text: string | null = null;
    if (frame.phase === "base") text = "fib(0) = 0, fib(1) = 1";
    if (frame.phase === "fill" && current !== null)
        text = `${frame.table[current - 1]} + ${frame.table[current - 2]} = ${frame.table[current]}`;
    if (frame.phase === "answer") text = `fib(${input.n}) = ${frame.table[input.n]}`;
    if (frame.phase === "trim") text = "only the last two are needed";
    const focus = current ?? 0;

    return (
        <Stage label={`A table of fib values up to ${input.n}`} caption="fill from the bottom up">
            <BlockRow cells={cells} gap={GAP} />
            <FloorText at={[-1.1, 0.7, 0]} text="fib" size={15} />
            {text ? (
                <Tag
                    at={[
                        slotX(focus, GAP) + 0.5,
                        0.5,
                        SHELF.height + heightOf(frame.table[focus] ?? 0),
                    ]}
                    text={text}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const filled = frame.table.filter(value => value !== null).length;
    return (
        <SidePanel
            title="The table"
            badge={`${filled} / ${frame.table.length} filled`}
            isHighlighted={panel === "table"}
        >
            <CellRow
                cells={frame.table.map((value, index) => {
                    let state: CellState | null = value === null ? "dead" : "good";
                    if (index === frame.current) state = "hot";
                    if (frame.phase === "trim" && index < frame.table.length - 2) state = "dead";
                    return { label: value ?? "?", state };
                })}
            />
            <StatRow label="Additions" value={Math.max(filled - 2, 0)} tickOn={filled} />
            <StatRow
                label="Memory kept"
                hint={frame.phase === "trim" ? "two variables" : "the whole table"}
                value={frame.phase === "trim" ? 2 : frame.table.length}
                isActive={frame.phase === "trim"}
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    base: [2],
    fill: [3, 4],
    answer: [5],
    trim: [5],
};

const DEFAULT_INPUT: Input = { n: 7 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "tabulation");

export const tabulation: Lesson<Input, Frame> = {
    id: "tabulation",
    pseudocode: [
        "fib(n):",
        "    table[0] = 0; table[1] = 1",
        "    for i in 2 .. n:",
        "        table[i] = table[i - 1] + table[i - 2]",
        "    return table[n]",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Start from the bottom",
            short: "Idea",
            kind: "concept",
            frame: 0,
            body: (
                <p>
                    Memoization starts at the big question and works down.{" "}
                    <strong>Tabulation</strong> goes the other way: answer the smallest questions
                    first, in a table, and build upwards until the big one is answered too.
                </p>
            ),
        },
        {
            title: "The base cases",
            short: "Base",
            kind: "step",
            badge: "Setup",
            frame: at(frame => frame.phase === "base"),
            panel: "table",
            body: (
                <p>
                    Some answers need no work: fib(0) = 0 and fib(1) = 1. Write them into the first
                    two cells.
                </p>
            ),
        },
        {
            title: "Each from the two before",
            short: "fib(2)",
            kind: "step",
            badge: "Fill",
            frame: at(frame => frame.phase === "fill" && frame.current === 2),
            body: (
                <p>
                    Cell 2 reads the two cells to its left: 1 + 0 = <strong>1</strong>. Both were
                    already filled, so there is no recursion and nothing to wait for.
                </p>
            ),
        },
        {
            title: "Left to right",
            short: "Fill",
            kind: "step",
            badge: "Fill",
            frame: at(frame => frame.phase === "fill" && frame.current === 5),
            body: (
                <p>
                    Keep going left to right. Filling in this order guarantees that whatever a cell
                    needs is already in the table. Cell 5 is 3 + 2 = <strong>5</strong>.
                </p>
            ),
        },
        {
            title: "The answer is the last cell",
            short: "Answer",
            kind: "result",
            frame: at(frame => frame.phase === "answer"),
            panel: "table",
            body: (
                <p>
                    The last cell holds fib(7) = <strong>13</strong>. Each cell took one addition.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(n) time and O(n) space, with a plain loop instead of recursion.",
                tone: "scale",
            },
        },
        {
            title: "Keep only what you need",
            short: "Refine",
            kind: "idea",
            badge: "Refine",
            frame: TOUR.length - 1,
            panel: "table",
            body: (
                <p>
                    Each cell only ever reads the two cells before it. So keep just two variables
                    and slide them along: the same answer in <strong>O(1)</strong> space.
                </p>
            ),
            note: {
                label: "MEMO OR TABLE?",
                text: "A memo is easier to write from a recursive idea. A table avoids deep recursion and can often be trimmed like this.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
