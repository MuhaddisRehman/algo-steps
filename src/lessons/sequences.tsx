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

/** `down` labels the rows, `across` the columns. */
type Input = { down: string; across: string };

type Phase = "start" | "match" | "differ" | "trace" | "done";

type Frame = {
    /** common[i][j] = longest common subsequence of the first i and first j letters. */
    common: (number | null)[][];
    phase: Phase;
    cell: [number, number] | null;
    route: [number, number][];
    /** Letters collected so far by the trace back, in reading order. */
    letters: string;
};

const GAP = 1.15;

function makeFrames({ down, across }: Input): Frame[] {
    const common: (number | null)[][] = Array.from({ length: down.length + 1 }, (_, row) =>
        Array.from({ length: across.length + 1 }, (_, column) =>
            row === 0 || column === 0 ? 0 : null
        )
    );
    const frames: Frame[] = [];
    const route: [number, number][] = [];
    let letters = "";
    const push = (phase: Phase, cell: [number, number] | null = null) =>
        frames.push({
            common: common.map(row => [...row]),
            phase,
            cell,
            route: [...route],
            letters,
        });
    const read = (row: number, column: number) => common[row][column] as number;

    push("start");
    for (let row = 1; row <= down.length; row += 1)
        for (let column = 1; column <= across.length; column += 1) {
            const isMatch = down[row - 1] === across[column - 1];
            common[row][column] = isMatch
                ? read(row - 1, column - 1) + 1
                : Math.max(read(row - 1, column), read(row, column - 1));
            push(isMatch ? "match" : "differ", [row, column]);
        }
    let row = down.length;
    let column = across.length;
    while (row > 0 && column > 0) {
        route.push([row, column]);
        if (down[row - 1] === across[column - 1]) {
            letters = down[row - 1] + letters;
            push("trace", [row, column]);
            row -= 1;
            column -= 1;
        } else {
            push("trace", [row, column]);
            if (read(row - 1, column) >= read(row, column - 1)) row -= 1;
            else column -= 1;
        }
    }
    push("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { down, across } = input;
    const [cellRow, cellColumn] = frame.cell ?? [-1, -1];
    const isRead = (row: number, column: number) => {
        if (frame.phase === "match") return row === cellRow - 1 && column === cellColumn - 1;
        if (frame.phase === "differ")
            return (
                (row === cellRow - 1 && column === cellColumn) ||
                (row === cellRow && column === cellColumn - 1)
            );
        return false;
    };
    const isOnRoute = (row: number, column: number) =>
        frame.route.some(([routeRow, routeColumn]) => routeRow === row && routeColumn === column);
    const cell = (row: number, column: number): BoardCell => {
        const value = frame.common[row][column];
        if (value === null) return { tone: "ghost" };
        let tone: BoardCell["tone"] = row === 0 || column === 0 ? "faded" : "plain";
        if (isRead(row, column)) tone = "tint";
        if (isOnRoute(row, column)) tone = down[row - 1] === across[column - 1] ? "good" : "tint";
        if (row === cellRow && column === cellColumn) tone = "hot";
        return { label: value, h: 0.2 + value * 0.35, tone };
    };
    let text: string | null = null;
    if (frame.phase === "match") text = `${down[cellRow - 1]} = ${down[cellRow - 1]}: diagonal + 1`;
    if (frame.phase === "differ")
        text = `${down[cellRow - 1]} ≠ ${across[cellColumn - 1]}: best of above, left`;
    if (frame.phase === "trace")
        text =
            down[cellRow - 1] === across[cellColumn - 1]
                ? `keep ${down[cellRow - 1]}`
                : "step toward the bigger";
    if (frame.phase === "done") text = `shared: ${frame.letters}`;
    const [x, y] = frame.cell
        ? cellAt(cellRow, cellColumn, GAP)
        : cellAt(down.length, across.length, GAP);

    return (
        <Stage
            label={`What ${down} and ${across} have in common`}
            caption="longest common subsequence"
        >
            <GridBoard
                rows={down.length + 1}
                columns={across.length + 1}
                gap={GAP}
                cell={cell}
                columnLabels={["–", ...across]}
                rowLabels={["–", ...Array.from(down, (_, index) => down.slice(0, index + 1))]}
            />
            {text ? (
                <Tag at={[x + 0.5, y + 0.5, 1]} text={text} offset={[70, -70]} isAccent />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const [row, column] = frame.cell ?? [0, 0];
    const best = frame.common[input.down.length][input.across.length];
    return (
        <SidePanel
            title="Two words"
            badge={best === null ? "filling" : `longest ${best}`}
            isHighlighted={panel === "words"}
        >
            <CellRow
                label={input.down}
                cells={Array.from(input.down, (letter, index) => ({
                    label: letter,
                    state:
                        index === row - 1 ? "hot" : frame.letters.includes(letter) ? "good" : null,
                }))}
            />
            <CellRow
                label={input.across}
                cells={Array.from(input.across, (letter, index) => ({
                    label: letter,
                    state:
                        index === column - 1
                            ? "hot"
                            : frame.letters.includes(letter)
                              ? "good"
                              : null,
                }))}
            />
            <StatRow
                label="Shared letters found"
                value={frame.letters || "–"}
                isActive={frame.letters !== ""}
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    match: [3, 4],
    differ: [5, 6],
    trace: [7],
    done: [7],
};

const DEFAULT_INPUT: Input = { down: "TAN", across: "ANTS" };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "sequences");

export const sequences: Lesson<Input, Frame> = {
    id: "sequences",
    pseudocode: [
        "first row and first column = 0",
        "for each cell (i, j):",
        "    if a[i] == b[j]:",
        "        common[i][j] = common[i - 1][j - 1] + 1",
        "    else:",
        "        common[i][j] = max(above, left)",
        "walk back from the corner, keeping matched letters",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "What two sequences share",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    What is the longest run of letters that appears, in order, in both{" "}
                    <strong>TAN</strong> and <strong>ANTS</strong>? Gaps are allowed. Each cell of
                    the table answers it for a beginning of each word: row TA with column ANT asks
                    about "TA" and "ANT".
                </p>
            ),
            note: {
                label: "WHERE YOU MEET IT",
                text: "File comparison tools and DNA alignment are built on this table.",
                tone: "idea",
            },
        },
        {
            title: "When the letters match",
            short: "Match",
            kind: "step",
            badge: "Rule one",
            frame: at(frame => frame.phase === "match"),
            body: (
                <p>
                    Row T meets column T. The last letters are equal, so they can be paired up: take
                    the answer without both of them, diagonally up-left, and add one. 0 + 1 ={" "}
                    <strong>1</strong>.
                </p>
            ),
        },
        {
            title: "When they differ",
            short: "Differ",
            kind: "step",
            badge: "Rule two",
            frame: at(
                frame => frame.phase === "differ" && frame.cell?.[0] === 1 && frame.cell[1] === 4
            ),
            body: (
                <p>
                    Row T meets column S. They differ, so at least one of them is not used. Drop
                    either letter and keep the better answer: the cell above or the cell to the
                    left. Here that is <strong>1</strong>.
                </p>
            ),
        },
        {
            title: "Fill the table",
            short: "Fill",
            kind: "step",
            badge: "Fill",
            frame: at(
                frame => frame.phase === "differ" && frame.cell?.[0] === 3 && frame.cell[1] === 4
            ),
            panel: "words",
            body: (
                <p>
                    Every cell uses one of the two rules, row by row. The bottom-right corner
                    compares the whole words: they share <strong>2</strong> letters.
                </p>
            ),
        },
        {
            title: "Read the letters back",
            short: "Trace back",
            kind: "step",
            badge: "Trace back",
            frame: at(frame => frame.phase === "trace" && frame.letters === "AN"),
            body: (
                <p>
                    Walk back from the corner. Where the letters differ, step toward the bigger
                    neighbour. Where they match, keep the letter and step diagonally. The kept
                    letters, read in order, are <strong>AN</strong>.
                </p>
            ),
        },
        {
            title: "One pattern, many problems",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "words",
            body: (
                <p>
                    A table with one word down the side and one across, filled from small beginnings
                    to the whole words, solves a family of problems. Edit distance is next.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(m × n) time and space for words of length m and n.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
