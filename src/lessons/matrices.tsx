import type { ReactNode } from "react";
import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { RowCell } from "../components/iso/block-row";

import { project } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { GridBoard } from "../components/iso/grid-board";
import { cellAt, slotX } from "../components/iso/layout";

type Position = [row: number, column: number];

type Input = { rows: number; columns: number; target: Position };

type Phase = "grid" | "access" | "storage" | "walk" | "neighbours";

type Frame = {
    phase: Phase;
    focus: Position | null;
    /** Cells visited so far by a row-by-row walk. */
    visited: number;
    neighbours: Position[];
};

const FLAT_GAP = 1.05;

function makeFrames({ rows, columns, target }: Input): Frame[] {
    const frames: Frame[] = [];
    const add = (phase: Phase, focus: Position | null, visited = 0, neighbours: Position[] = []) =>
        frames.push({ phase, focus, visited, neighbours });

    add("grid", null);
    add("access", target);
    add("storage", target);
    for (let flat = 0; flat < rows * columns; flat += 1)
        add("walk", [Math.floor(flat / columns), flat % columns], flat + 1);
    const [row, column] = target;
    const neighbours = (
        [
            [row - 1, column],
            [row + 1, column],
            [row, column - 1],
            [row, column + 1],
        ] as Position[]
    ).filter(
        ([otherRow, otherColumn]) =>
            otherRow >= 0 && otherRow < rows && otherColumn >= 0 && otherColumn < columns
    );
    add("neighbours", target, 0, neighbours);
    return frames;
}

function Shifted({ y, children }: { y: number; children: ReactNode }) {
    const [x, shiftY] = project(0, y, 0);
    return <g style={{ transform: `translate(${x}px, ${shiftY}px)` }}>{children}</g>;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { rows, columns } = input;
    const flatOf = (row: number, column: number) => row * columns + column;
    const isFocus = (row: number, column: number) =>
        frame.focus !== null && frame.focus[0] === row && frame.focus[1] === column;
    const toneFor = (row: number, column: number): BlockTone => {
        if (isFocus(row, column)) return "hot";
        if (
            frame.neighbours.some(
                ([otherRow, otherColumn]) => otherRow === row && otherColumn === column
            )
        )
            return "tint";
        if (frame.phase === "walk" && flatOf(row, column) < frame.visited) return "good";
        return "plain";
    };
    const showsFlat = frame.phase === "storage" || frame.phase === "walk";
    const flat: RowCell[] = Array.from({ length: rows * columns }, (_, index) => {
        const row = Math.floor(index / columns);
        const column = index % columns;
        return { label: index + 1, tone: toneFor(row, column) };
    });
    const [focusX, focusY] = frame.focus ? cellAt(frame.focus[0], frame.focus[1]) : [0, 0];
    const flatY = rows * 1.15 + 1.6;

    return (
        <Stage label="A grid of rows and columns" caption={`${rows} rows × ${columns} columns`}>
            <GridBoard
                rows={rows}
                columns={columns}
                columnLabels={Array.from({ length: columns }, (_, column) => String(column))}
                rowLabels={Array.from({ length: rows }, (_, row) => `row ${row}`)}
                cell={(row, column) => ({
                    label: flatOf(row, column) + 1,
                    tone: toneFor(row, column),
                    h: isFocus(row, column) ? 0.6 : 0.3,
                })}
            />
            {showsFlat ? (
                <Shifted y={flatY}>
                    <BlockRow cells={flat} gap={FLAT_GAP} />
                </Shifted>
            ) : null}
            {frame.phase === "access" && frame.focus ? (
                <Tag
                    at={[focusX + 0.5, focusY + 0.5, 0.6]}
                    text={`grid[${frame.focus[0]}][${frame.focus[1]}]`}
                    offset={[60, -60]}
                    isAccent
                />
            ) : null}
            {frame.phase === "storage" && frame.focus ? (
                <Tag
                    at={[slotX(flatOf(...frame.focus), FLAT_GAP) + 0.5, flatY + 0.5, 1.4]}
                    text={`${frame.focus[0]} × ${columns} + ${frame.focus[1]} = ${flatOf(...frame.focus)}`}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const focus = frame.focus;
    return (
        <SidePanel title="Finding a cell" isHighlighted={panel === "cell"}>
            {focus ? (
                <>
                    <StatRow label="Row" value={focus[0]} />
                    <StatRow label="Column" value={focus[1]} />
                    <StatRow
                        label="Place in memory"
                        hint={`row × ${input.columns} + column`}
                        value={focus[0] * input.columns + focus[1]}
                        isActive
                        tickOn={`${focus[0]}-${focus[1]}`}
                    />
                </>
            ) : (
                <p className="muted">Pick a row and a column to find a cell.</p>
            )}
            {frame.phase === "neighbours" ? (
                <p className="muted">
                    Neighbours:{" "}
                    {frame.neighbours.map(([row, column]) => `(${row}, ${column})`).join(", ")}
                </p>
            ) : null}
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    grid: [],
    access: [1],
    storage: [2],
    walk: [3, 4, 5],
    neighbours: [6, 7],
};

const DEFAULT_INPUT: Input = { rows: 3, columns: 4, target: [1, 2] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "matrices");

export const matrices: Lesson<Input, Frame> = {
    id: "matrices",
    pseudocode: [
        "value = grid[row][column]",
        "# stored at row × columns + column",
        "for row from 0 to rows - 1:",
        "    for column from 0 to columns - 1:",
        "        visit grid[row][column]",
        "neighbours of (row, column):",
        "    (row ± 1, column) and (row, column ± 1), inside the grid",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Rows and columns",
            short: "Grid",
            kind: "concept",
            frame: at(frame => frame.phase === "grid"),
            body: (
                <p>
                    A <strong>2D array</strong> lays values out in rows and columns, like a
                    spreadsheet or a game board. This one has 3 rows of 4.
                </p>
            ),
        },
        {
            title: "Two numbers find a cell",
            short: "Access",
            kind: "step",
            badge: "Access",
            frame: at(frame => frame.phase === "access"),
            panel: "cell",
            body: (
                <p>
                    <code>grid[1][2]</code> means row 1, column 2, both counted from 0. Reading it
                    is as quick as reading any array slot.
                </p>
            ),
        },
        {
            title: "Really one long row",
            short: "Storage",
            kind: "step",
            badge: "Storage",
            frame: at(frame => frame.phase === "storage"),
            body: (
                <p>
                    Memory is one line, so the rows are stored one after another. Row 1, column 2
                    lands at 1 × 4 + 2 = <strong>6</strong>. One multiply and one add.
                </p>
            ),
        },
        {
            title: "Which way you walk matters",
            short: "Traverse",
            kind: "step",
            badge: "Traverse",
            frame: at(frame => frame.phase === "walk" && frame.visited === 6),
            body: (
                <p>
                    Walking row by row visits memory in order, slot after slot. Walking column by
                    column jumps 4 slots each time, even though it visits the same cells.
                </p>
            ),
            note: {
                label: "RULE OF THUMB",
                text: "Loop over rows outside and columns inside. The processor's cache loads neighbouring slots together.",
                tone: "idea",
            },
        },
        {
            title: "Neighbours",
            short: "Neighbours",
            kind: "step",
            badge: "Pattern",
            frame: TOUR.length - 1,
            body: (
                <p>
                    The cells above, below, left and right of (1, 2) differ by one in a single
                    coordinate. Mazes, flood fill and grid paths all start from this pattern. Check
                    the edges: a corner cell has only two neighbours.
                </p>
            ),
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
