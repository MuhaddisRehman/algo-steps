import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BoardCell } from "../components/iso/grid-board";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { cellAt } from "../components/iso/layout";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { GridBoard } from "../components/iso/grid-board";

type Input = { size: number };

type Phase = "start" | "place" | "dead-end" | "remove" | "solved";

type Frame = {
    /** Column of the queen in each filled row, top row first. */
    queens: number[];
    phase: Phase;
    /** Square just placed or removed, or the row that ran out of squares. */
    focus: [number, number] | null;
    placements: number;
    backtracks: number;
};

const GAP = 1.15;
const LETTERS = "abcdefgh";

function isAttacked(queens: number[], row: number, column: number): boolean {
    return queens.some(
        (queenColumn, queenRow) =>
            queenColumn === column || Math.abs(queenColumn - column) === Math.abs(queenRow - row)
    );
}

function makeFrames({ size }: Input): Frame[] {
    const queens: number[] = [];
    const frames: Frame[] = [];
    let placements = 0;
    let backtracks = 0;
    const push = (phase: Phase, focus: [number, number] | null = null) =>
        frames.push({ queens: [...queens], phase, focus, placements, backtracks });

    const solve = (row: number): boolean => {
        if (row === size) return true;
        let hasOption = false;
        for (let column = 0; column < size; column += 1) {
            if (isAttacked(queens, row, column)) continue;
            hasOption = true;
            queens.push(column);
            placements += 1;
            push("place", [row, column]);
            if (solve(row + 1)) return true;
            queens.pop();
            backtracks += 1;
            push("remove", [row, column]);
        }
        if (!hasOption) push("dead-end", [row, -1]);
        return false;
    };

    push("start");
    solve(0);
    push("solved");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { size } = input;
    const [focusRow, focusColumn] = frame.focus ?? [-1, -1];
    const cell = (row: number, column: number): BoardCell => {
        if (frame.queens[row] === column) {
            const isNew = frame.phase === "place" && row === focusRow;
            return {
                label: "♛",
                h: 0.9,
                tone: frame.phase === "solved" ? "good" : isNew ? "hot" : "tint",
            };
        }
        if (frame.phase === "remove" && row === focusRow && column === focusColumn)
            return { label: "↩", tone: "ghost" };
        if (frame.phase === "dead-end" && row === focusRow) return { label: "×", tone: "hot" };
        if (row >= frame.queens.length && isAttacked(frame.queens, row, column))
            return { label: "×", tone: "faded" };
        return { tone: (row + column) % 2 === 0 ? "plain" : "tint" };
    };
    let text: string | null = null;
    if (frame.phase === "place") text = `queen on ${LETTERS[focusColumn]}${focusRow + 1}`;
    if (frame.phase === "remove") text = `take back ${LETTERS[focusColumn]}${focusRow + 1}`;
    if (frame.phase === "dead-end") text = `row ${focusRow + 1}: no safe square`;
    if (frame.phase === "solved") text = "four queens, no attacks";
    const [tagX, tagY] = cellAt(
        Math.max(focusRow, 0),
        focusColumn >= 0 ? focusColumn : size - 1,
        GAP
    );

    return (
        <Stage label={`${size} queens on a ${size} × ${size} board`} caption="one queen per row">
            <GridBoard
                rows={size}
                columns={size}
                gap={GAP}
                cell={cell}
                columnLabels={Array.from({ length: size }, (_, column) => LETTERS[column])}
                rowLabels={Array.from({ length: size }, (_, row) => `row ${row + 1}`)}
            />
            {text ? (
                <Tag
                    at={[tagX + 0.5, tagY + 0.5, frame.phase === "place" ? 0.9 : 0.2]}
                    text={text}
                    offset={[70, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="The search"
            badge={`${frame.queens.length} / ${input.size} placed`}
            isHighlighted={panel === "search"}
        >
            <CellRow
                cells={Array.from({ length: input.size }, (_, row) => {
                    const column = frame.queens[row];
                    let state: CellState | null = column === undefined ? "dead" : "good";
                    if (frame.focus?.[0] === row) state = "hot";
                    return {
                        label: column === undefined ? "·" : `${LETTERS[column]}${row + 1}`,
                        state,
                    };
                })}
            />
            <StatRow label="Queens placed" value={frame.placements} tickOn={frame.placements} />
            <StatRow
                label="Taken back"
                value={frame.backtracks}
                tickOn={frame.backtracks}
                isActive={frame.phase === "remove"}
            />
            <p className="muted">A cross marks a square some queen already attacks.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    place: [4, 5, 6],
    "dead-end": [8],
    remove: [7],
    solved: [2],
};

const DEFAULT_INPUT: Input = { size: 4 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "n-queens");
const placedAt = (row: number, column: number) =>
    at(frame => frame.phase === "place" && frame.focus?.[0] === row && frame.focus[1] === column);

export const nQueens: Lesson<Input, Frame> = {
    id: "n-queens",
    pseudocode: [
        "place(row):",
        "    if row == n: return true      # all placed",
        "    for column in 0 .. n - 1:",
        "        if column is not attacked:",
        "            put a queen at (row, column)",
        "            if place(row + 1): return true",
        "            take the queen back   # backtrack",
        "    return false                  # dead end",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Four queens, no attacks",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Put four queens on a 4 × 4 board so that no two share a row, a column or a
                    diagonal. Since each row must hold exactly one queen, we fill the board{" "}
                    <strong>one row at a time</strong>.
                </p>
            ),
        },
        {
            title: "Place one, cross out what it attacks",
            short: "Place a1",
            kind: "step",
            badge: "Place",
            frame: placedAt(0, 0),
            panel: "search",
            body: (
                <p>
                    The first queen goes on <strong>a1</strong>, the first square of row 1. Every
                    square it attacks below, along its column and its diagonal, is crossed out.
                </p>
            ),
        },
        {
            title: "The next row",
            short: "Place c2",
            kind: "step",
            badge: "Place",
            frame: placedAt(1, 2),
            body: (
                <p>
                    In row 2, a2 and b2 are attacked. The first safe square is <strong>c2</strong>,
                    so the second queen goes there and crosses out more squares.
                </p>
            ),
        },
        {
            title: "A dead end",
            short: "Stuck",
            kind: "warning",
            badge: "Dead end",
            frame: at(frame => frame.phase === "dead-end"),
            body: (
                <p>
                    Every square in row 3 is now attacked. No queen fits, so the choices above
                    cannot lead to a solution. There is no point looking at row 4.
                </p>
            ),
        },
        {
            title: "Step back and try the next",
            short: "Backtrack",
            kind: "step",
            badge: "Backtrack",
            frame: placedAt(1, 3),
            panel: "search",
            body: (
                <p>
                    Take back the most recent queen, c2, and move on to the next safe square in the
                    same row: <strong>d2</strong>. The search carries on from there, and backs up
                    again whenever a row runs out.
                </p>
            ),
        },
        {
            title: "A solution",
            short: "Solved",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "search",
            body: (
                <p>
                    After backing all the way up to move the first queen to b1, every row finds a
                    square: <strong>b1, d2, a3, c4</strong>. No two queens attack each other.
                </p>
            ),
            note: {
                label: "THE PATTERN",
                text: "Place, check, and back up at a dead end. Crossing out early prunes whole branches before they grow.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
