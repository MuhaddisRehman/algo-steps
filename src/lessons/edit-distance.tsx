import type { Lesson, SimulationProps } from "./types";
import type { BoardCell } from "../components/iso/grid-board";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { cellAt } from "../components/iso/layout";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { GridBoard } from "../components/iso/grid-board";

/** Turn `from` (down the side) into `to` (across the top). */
type Input = { from: string; to: string };

type Phase = "start" | "differ" | "match" | "trace" | "done";

type Frame = {
    /** edits[i][j] = fewest edits turning the first i letters of `from` into the first j of `to`. */
    edits: (number | null)[][];
    phase: Phase;
    cell: [number, number] | null;
    route: [number, number][];
    /** Edits found by the trace back, first edit first. */
    operations: string[];
};

const GAP = 1.15;

function makeFrames({ from, to }: Input): Frame[] {
    const edits: (number | null)[][] = Array.from({ length: from.length + 1 }, (_, row) =>
        Array.from({ length: to.length + 1 }, (_, column) => {
            if (row === 0) return column;
            return column === 0 ? row : null;
        })
    );
    const frames: Frame[] = [];
    const route: [number, number][] = [];
    const operations: string[] = [];
    const push = (phase: Phase, cell: [number, number] | null = null) =>
        frames.push({
            edits: edits.map(row => [...row]),
            phase,
            cell,
            route: [...route],
            operations: [...operations],
        });
    const read = (row: number, column: number) => edits[row][column] as number;

    push("start");
    for (let row = 1; row <= from.length; row += 1)
        for (let column = 1; column <= to.length; column += 1) {
            const isMatch = from[row - 1] === to[column - 1];
            edits[row][column] = isMatch
                ? read(row - 1, column - 1)
                : 1 +
                  Math.min(read(row - 1, column - 1), read(row - 1, column), read(row, column - 1));
            push(isMatch ? "match" : "differ", [row, column]);
        }
    let row = from.length;
    let column = to.length;
    while (row > 0 || column > 0) {
        route.push([row, column]);
        if (row > 0 && column > 0 && from[row - 1] === to[column - 1]) {
            operations.unshift(`keep ${from[row - 1]}`);
            row -= 1;
            column -= 1;
        } else if (row > 0 && column > 0 && read(row, column) === read(row - 1, column - 1) + 1) {
            operations.unshift(`${from[row - 1]} → ${to[column - 1]}`);
            row -= 1;
            column -= 1;
        } else if (column > 0 && (row === 0 || read(row, column) === read(row, column - 1) + 1)) {
            operations.unshift(`insert ${to[column - 1]}`);
            column -= 1;
        } else {
            operations.unshift(`delete ${from[row - 1]}`);
            row -= 1;
        }
        push("trace", route[route.length - 1]);
    }
    route.push([0, 0]);
    push("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { from, to } = input;
    const [cellRow, cellColumn] = frame.cell ?? [-1, -1];
    const isRead = (row: number, column: number) => {
        if (frame.phase === "match") return row === cellRow - 1 && column === cellColumn - 1;
        if (frame.phase === "differ")
            return (
                row >= cellRow - 1 &&
                row <= cellRow &&
                column >= cellColumn - 1 &&
                column <= cellColumn &&
                !(row === cellRow && column === cellColumn)
            );
        return false;
    };
    const isOnRoute = (row: number, column: number) =>
        frame.route.some(([routeRow, routeColumn]) => routeRow === row && routeColumn === column);
    const cell = (row: number, column: number): BoardCell => {
        const value = frame.edits[row][column];
        if (value === null) return { tone: "ghost" };
        let tone: BoardCell["tone"] = row === 0 || column === 0 ? "faded" : "plain";
        if (isRead(row, column)) tone = "tint";
        if (isOnRoute(row, column)) tone = "good";
        if (row === cellRow && column === cellColumn) tone = "hot";
        return { label: value, h: 0.2 + value * 0.3, tone };
    };
    let text: string | null = null;
    if (frame.phase === "differ")
        text = `${from[cellRow - 1]} ≠ ${to[cellColumn - 1]}: 1 + smallest neighbour`;
    if (frame.phase === "match")
        text = `${from[cellRow - 1]} = ${to[cellColumn - 1]}: copy diagonal`;
    if (frame.phase === "trace") text = frame.operations[0];
    if (frame.phase === "done") text = `${frame.edits[from.length][to.length]} edits`;
    const [x, y] = frame.cell ? cellAt(cellRow, cellColumn, GAP) : cellAt(0, 0, GAP);

    return (
        <Stage label={`Fewest edits from ${from} to ${to}`} caption="insert, delete or replace">
            <GridBoard
                rows={from.length + 1}
                columns={to.length + 1}
                gap={GAP}
                cell={cell}
                columnLabels={["–", ...to]}
                rowLabels={["–", ...Array.from(from, (_, index) => from.slice(0, index + 1))]}
            />
            {text ? (
                <Tag at={[x + 0.5, y + 0.5, 1]} text={text} offset={[70, -70]} isAccent />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const distance = frame.edits[input.from.length][input.to.length];
    const changes = frame.operations.filter(operation => !operation.startsWith("keep"));
    return (
        <SidePanel
            title="Two words"
            badge={`${input.from} → ${input.to}`}
            isHighlighted={panel === "words"}
        >
            <CellRow
                label="edits"
                cells={frame.operations.map(operation => ({
                    label: operation,
                    state: operation.startsWith("keep") ? "live" : "hot",
                }))}
                emptyLabel="trace back to list them"
            />
            <StatRow label="Edit distance" value={distance ?? "?"} isActive={distance !== null} />
            <StatRow label="Changes listed" value={changes.length} tickOn={changes.length} />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    differ: [5, 6],
    match: [3, 4],
    trace: [7],
    done: [7],
};

const DEFAULT_INPUT: Input = { from: "SEA", to: "EAT" };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "edit-distance");

export const editDistance: Lesson<Input, Frame> = {
    id: "edit-distance",
    pseudocode: [
        "first row = 0, 1, 2, …; first column = 0, 1, 2, …",
        "for each cell (i, j):",
        "    if a[i] == b[j]:",
        "        edits[i][j] = edits[i - 1][j - 1]      # free",
        "    else:",
        "        edits[i][j] = 1 + min(diagonal, above, left)",
        "walk back from the corner to list the edits",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "How far apart are two words?",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    How many single-letter edits turn <strong>SEA</strong> into <strong>EAT</strong>
                    ? An edit inserts, deletes or replaces one letter. The edge cells are easy:
                    turning a word into nothing takes one delete per letter, and building from
                    nothing takes one insert per letter.
                </p>
            ),
            note: {
                label: "WHERE YOU MEET IT",
                text: "Spell checkers suggest the words with the smallest edit distance from what you typed.",
                tone: "idea",
            },
        },
        {
            title: "When the letters differ",
            short: "Differ",
            kind: "step",
            badge: "Rule one",
            frame: at(frame => frame.phase === "differ"),
            body: (
                <p>
                    S against E: something must change. Replace (from the diagonal), delete S (from
                    above) or insert E (from the left), each costing one edit. Take the cheapest
                    neighbour and add one: 0 + 1 = <strong>1</strong>.
                </p>
            ),
        },
        {
            title: "When they match",
            short: "Match",
            kind: "step",
            badge: "Rule two",
            frame: at(frame => frame.phase === "match"),
            body: (
                <p>
                    E against E: the last letters already agree, so they cost nothing. Copy the
                    diagonal, the cost of everything before them: <strong>1</strong>.
                </p>
            ),
        },
        {
            title: "The whole table",
            short: "Fill",
            kind: "step",
            badge: "Fill",
            frame: at(
                frame => frame.cell?.[0] === 3 && frame.cell[1] === 3 && frame.phase !== "trace"
            ),
            panel: "words",
            body: (
                <p>
                    Filling row by row with the two rules ends in the corner, which compares the
                    whole words: <strong>2</strong> edits turn SEA into EAT.
                </p>
            ),
        },
        {
            title: "Which two changes",
            short: "Trace back",
            kind: "result",
            badge: "Trace back",
            frame: TOUR.length - 1,
            panel: "words",
            body: (
                <p>
                    Walk back from the corner along cells that explain each value. A diagonal step
                    on a match keeps a letter. Going up deletes, going left inserts. The two edits
                    are: delete S, then insert T.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(m × n) time for words of length m and n. Keeping two rows cuts memory to O(n), but then the edits cannot be traced back.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
