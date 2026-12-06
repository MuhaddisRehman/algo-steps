import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";

type Input = { rows: number; columns: number };

type Phase = "start" | "edge" | "fill" | "done";

type Frame = {
    table: (number | null)[][];
    phase: Phase;
    cell: [number, number] | null;
    fills: number;
};

const GAP = 1.25;
const SIZE = 1.05;

function makeFrames({ rows, columns }: Input): Frame[] {
    const table: (number | null)[][] = Array.from({ length: rows }, () =>
        Array<number | null>(columns).fill(null)
    );
    const frames: Frame[] = [];
    let fills = 0;
    const add = (phase: Phase, cell: [number, number] | null) =>
        frames.push({ table: table.map(row => [...row]), phase, cell, fills });

    add("start", null);
    for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
            fills += 1;
            if (row === 0 || column === 0) {
                table[row][column] = 1;
                add("edge", [row, column]);
            } else {
                table[row][column] = (table[row - 1][column] ?? 0) + (table[row][column - 1] ?? 0);
                add("fill", [row, column]);
            }
        }
    }
    add("done", [rows - 1, columns - 1]);
    return frames;
}

function heightFor(value: number): number {
    return 0.3 + Math.log2(value + 1) * 0.45;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const view = viewFor(
        [
            {
                x: -0.3,
                y: -0.3,
                z: 0,
                w: input.columns * GAP + 0.3,
                d: input.rows * GAP + 0.3,
                h: heightFor(35) + 0.5,
            },
        ],
        40,
        40
    );
    const cells = [];
    for (let row = 0; row < input.rows; row += 1)
        for (let column = 0; column < input.columns; column += 1) cells.push([row, column]);
    cells.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
    const [currentRow, currentColumn] = frame.cell ?? [-1, -1];
    const isSource = (row: number, column: number) =>
        frame.phase === "fill" &&
        ((row === currentRow - 1 && column === currentColumn) ||
            (row === currentRow && column === currentColumn - 1));

    return (
        <Stage
            view={view}
            label="Counting paths through a grid"
            caption="moves: right or down only"
        >
            {cells.map(([row, column]) => {
                const value = frame.table[row][column];
                const isCurrent = row === currentRow && column === currentColumn;
                const isGoal = row === input.rows - 1 && column === input.columns - 1;
                let tone: BlockTone = value === null ? "ghost" : "plain";
                if (isSource(row, column)) tone = "tint";
                if (isCurrent) tone = frame.phase === "done" ? "good" : "hot";
                if (row === 0 && column === 0 && value !== null && !isCurrent) tone = "dark";
                return (
                    <Block
                        key={`${row}-${column}`}
                        x={column * GAP}
                        y={row * GAP}
                        w={SIZE}
                        d={SIZE}
                        h={value === null ? 0.12 : heightFor(value)}
                        label={value === null ? (isGoal ? "★" : undefined) : value}
                        labelSize={16}
                        tone={tone}
                        isStatic={value === null}
                    />
                );
            })}
            {frame.phase === "fill" && frame.cell ? (
                <Tag
                    at={[
                        currentColumn * GAP + SIZE,
                        currentRow * GAP + SIZE / 2,
                        heightFor(frame.table[currentRow][currentColumn] ?? 1),
                    ]}
                    text={`${frame.table[currentRow - 1][currentColumn]} from above + ${frame.table[currentRow][currentColumn - 1]} from left`}
                    offset={[70, -60]}
                    isAccent
                />
            ) : null}
            {frame.phase === "done" ? (
                <Tag
                    at={[currentColumn * GAP + SIZE, currentRow * GAP + SIZE / 2, heightFor(35)]}
                    text={`${frame.table[currentRow][currentColumn]} paths`}
                    offset={[60, -50]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function factorial(value: number): number {
    return value <= 1 ? 1 : value * factorial(value - 1);
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const moves = input.rows + input.columns - 2;
    const brute = factorial(moves) / (factorial(input.rows - 1) * factorial(input.columns - 1));
    return (
        <>
            <SidePanel
                title="The table"
                badge={`${frame.fills} / ${input.rows * input.columns} cells`}
                isHighlighted={panel === "table"}
            >
                <table className="dp-table">
                    <tbody>
                        {frame.table.map((row, rowIndex) => (
                            <tr key={rowIndex}>
                                {row.map((value, columnIndex) => (
                                    <td
                                        key={columnIndex}
                                        className={
                                            frame.cell?.[0] === rowIndex &&
                                            frame.cell?.[1] === columnIndex
                                                ? "is-hot"
                                                : ""
                                        }
                                    >
                                        {value ?? "·"}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </SidePanel>
            <SidePanel title="Work compared" isHighlighted={panel === "cost"}>
                <StatRow
                    label="Fill the table"
                    hint="one addition per cell"
                    value={input.rows * input.columns}
                    isActive
                />
                <StatRow
                    label="Walk every path"
                    hint={`${moves} moves each`}
                    value={brute * moves}
                />
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = { start: [1], edge: [3, 4], fill: [5, 6], done: [7] };

const DEFAULT_INPUT: Input = { rows: 4, columns: 5 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "grid-paths");
const atCell = (row: number, column: number) =>
    at(frame => frame.cell?.[0] === row && frame.cell[1] === column);

export const gridPaths: Lesson<Input, Frame> = {
    id: "grid-paths",
    pseudocode: [
        "ways = table of rows × columns",
        "for each cell, row by row:",
        "    if cell is in the top row or left column:",
        "        ways[cell] = 1",
        "    else:",
        "        ways[cell] = ways[above] + ways[left]",
        "return ways[bottom right]",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "How many routes?",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    A robot starts in the top-left corner and must reach the star. It can only move
                    right or down. How many different routes are there?
                </p>
            ),
        },
        {
            title: "The edges are easy",
            short: "Edges",
            kind: "step",
            frame: atCell(0, 4),
            body: (
                <p>
                    Along the top row there is only one way to reach each cell: keep going right.
                    Each gets a <strong>1</strong>.
                </p>
            ),
        },
        {
            title: "Every cell comes from two places",
            short: "Recurrence",
            kind: "concept",
            frame: at(frame => frame.phase === "fill"),
            panel: "code",
            body: (
                <p>
                    The robot arrives either from above or from the left. So the number of routes to
                    a cell is the sum of those two cells.
                </p>
            ),
            note: {
                label: "KEY IDEA",
                text: "Solve each small problem once, store it, and build bigger answers from it.",
                tone: "idea",
            },
        },
        {
            title: "Fill row by row",
            short: "Fill",
            kind: "step",
            frame: atCell(2, 2),
            panel: "table",
            body: (
                <p>
                    Going row by row means the cells above and to the left are always ready. 3 from
                    above plus 3 from the left makes 6.
                </p>
            ),
        },
        {
            title: "Taller blocks, more routes",
            short: "Growth",
            kind: "step",
            frame: atCell(3, 2),
            body: (
                <p>
                    The counts grow quickly toward the far corner, because routes from both
                    directions keep adding up.
                </p>
            ),
        },
        {
            title: "35 routes",
            short: "Done",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    The bottom-right cell holds <strong>35</strong>. We never listed a single route,
                    we only did one addition per cell.
                </p>
            ),
        },
        {
            title: "Table beats brute force",
            short: "Cost",
            kind: "cost",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    Filling the table is <strong>O(rows × columns)</strong>. Walking every route
                    grows exponentially as the grid gets bigger.
                </p>
            ),
            note: {
                label: "SCALE",
                text: "A 20 × 20 grid has about 35 billion routes, but only 400 cells to fill.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
