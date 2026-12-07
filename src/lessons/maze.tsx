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

/** One string per row: "#" is a wall, "S" the start, "E" the exit, "." open floor. */
type Input = { rows: string[] };

type Cell = [row: number, column: number];

type Phase = "start" | "move" | "dead-end" | "back" | "found";

type Frame = {
    /** The current route from the start, last cell is where we stand. */
    path: Cell[];
    /** Cells we walked into and later backed out of. */
    abandoned: Cell[];
    phase: Phase;
    steps: number;
    backtracks: number;
};

const GAP = 1.15;
/** The fixed order every cell tries its neighbours in: right, down, left, up. */
const DIRECTIONS: Cell[] = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
];
const DIRECTION_NAMES = ["right", "down", "left", "up"];

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

function find(rows: string[], mark: string): Cell {
    const row = rows.findIndex(line => line.includes(mark));
    return [row, rows[row].indexOf(mark)];
}

function makeFrames({ rows }: Input): Frame[] {
    const path: Cell[] = [find(rows, "S")];
    const exit = find(rows, "E");
    const abandoned: Cell[] = [];
    const seen = new Set([path[0].join(",")]);
    const frames: Frame[] = [];
    let steps = 0;
    let backtracks = 0;
    const push = (phase: Phase) =>
        frames.push({ path: [...path], abandoned: [...abandoned], phase, steps, backtracks });
    const isOpen = ([row, column]: Cell) =>
        row >= 0 && row < rows.length && column >= 0 && column < rows[0].length
            ? rows[row][column] !== "#"
            : false;

    const walk = (): boolean => {
        const here = path[path.length - 1];
        if (same(here, exit)) return true;
        for (const [rowStep, columnStep] of DIRECTIONS) {
            const next: Cell = [here[0] + rowStep, here[1] + columnStep];
            if (!isOpen(next) || seen.has(next.join(","))) continue;
            seen.add(next.join(","));
            path.push(next);
            steps += 1;
            push("move");
            if (walk()) return true;
            abandoned.push(path.pop() as Cell);
            backtracks += 1;
            push("back");
        }
        push("dead-end");
        return false;
    };

    push("start");
    walk();
    push("found");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { rows } = input;
    const here = frame.path[frame.path.length - 1];
    const isOn = (cells: Cell[], row: number, column: number) =>
        cells.some(cell => same(cell, [row, column]));
    const cell = (row: number, column: number): BoardCell => {
        const mark = rows[row][column];
        if (mark === "#") return { h: 0.9, tone: "dark" };
        const label = mark === "S" || mark === "E" ? mark : undefined;
        if (same(here, [row, column])) {
            const isFound = frame.phase === "found";
            return { label: label ?? "●", h: 0.5, tone: isFound ? "good" : "hot" };
        }
        if (isOn(frame.path, row, column))
            return { label, h: 0.3, tone: frame.phase === "found" ? "good" : "tint" };
        if (isOn(frame.abandoned, row, column)) return { label: "×", tone: "faded" };
        return { label, tone: "plain" };
    };
    let text = "start here";
    if (frame.phase === "move") text = `step ${frame.steps}`;
    if (frame.phase === "dead-end") text = "dead end";
    if (frame.phase === "back") text = "back to the last choice";
    if (frame.phase === "found") text = "out!";
    const [x, y] = cellAt(here[0], here[1], GAP);

    return (
        <Stage label="Find a way through the maze" caption="try right, down, left, up">
            <GridBoard
                rows={rows.length}
                columns={rows[0].length}
                gap={GAP}
                cell={cell}
                columnLabels={Array.from(rows[0], (_, column) => String(column))}
                rowLabels={rows.map((_, row) => `row ${row}`)}
            />
            <Tag at={[x + 0.5, y + 0.5, 0.5]} text={text} offset={[60, -60]} isAccent />
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="The walk"
            badge={`${frame.path.length - 1} steps deep`}
            isHighlighted={panel === "walk"}
        >
            <CellRow
                cells={frame.path.map((cell, index) => ({
                    key: cell.join(","),
                    label: cell.join(","),
                    state: index === frame.path.length - 1 ? "hot" : "live",
                }))}
            />
            <StatRow label="Steps forward" value={frame.steps} tickOn={frame.steps} />
            <StatRow
                label="Steps back"
                value={frame.backtracks}
                tickOn={frame.backtracks}
                isActive={frame.phase === "back"}
            />
            <p className="muted">Order tried at every cell: {DIRECTION_NAMES.join(", ")}.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    move: [3, 4, 5],
    "dead-end": [8],
    back: [7],
    found: [2],
};

const DEFAULT_INPUT: Input = { rows: ["S.#.", "....", "##.#", "...E"] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "maze");
const standingOn = (frame: Frame, row: number, column: number) =>
    same(frame.path[frame.path.length - 1], [row, column]);

export const maze: Lesson<Input, Frame> = {
    id: "maze",
    pseudocode: [
        "walk(cell):",
        "    if cell is the exit: return true",
        "    for next in right, down, left, up:",
        "        if next is open and not visited:",
        "            step into next",
        "            if walk(next): return true",
        "            step back to cell        # backtrack",
        "    return false                     # dead end",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A way through",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Get from <strong>S</strong> to <strong>E</strong>, moving one square at a time
                    and never through a wall. We cannot see the whole maze at once, only the squares
                    next to us.
                </p>
            ),
        },
        {
            title: "Pick an order and keep to it",
            short: "Walk",
            kind: "step",
            frame: at(frame => frame.phase === "move" && standingOn(frame, 1, 3)),
            panel: "walk",
            body: (
                <p>
                    At every square, try the neighbours in the same order: right, down, left, up.
                    Take the first one that is open and not yet visited. Here that leads along the
                    second row to the right-hand wall.
                </p>
            ),
        },
        {
            title: "Back up to the last choice",
            short: "Back up",
            kind: "step",
            badge: "Backtrack",
            frame: at(frame => frame.phase === "back" && standingOn(frame, 1, 2)),
            body: (
                <p>
                    Up in the top-right corner every way is blocked or visited: a dead end. Step
                    back one square at a time until a square still has an untried neighbour. That is
                    (1, 2), which can still go down.
                </p>
            ),
        },
        {
            title: "Carry on from there",
            short: "Carry on",
            kind: "step",
            frame: at(frame => frame.phase === "move" && standingOn(frame, 3, 2)),
            body: (
                <p>
                    Try the next option in the usual order. Down from (1, 2) is open, and so is down
                    again. The crossed squares are never tried twice.
                </p>
            ),
        },
        {
            title: "Out",
            short: "Out",
            kind: "result",
            badge: "Found",
            frame: TOUR.length - 1,
            panel: "walk",
            body: (
                <p>
                    One step right reaches <strong>E</strong>. The green squares are the route that
                    worked. It is a way out, though not always the shortest one.
                </p>
            ),
        },
        {
            title: "The same search everywhere",
            short: "Pattern",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Go forward while you can, and back up to the latest choice when you cannot. This
                    is <strong>depth-first search</strong> with backtracking, and it solves puzzles,
                    games and scheduling problems the same way.
                </p>
            ),
            note: {
                label: "GOOD TO KNOW",
                text: "Each square is entered at most once, so the walk is O(rows × columns). For the shortest route, use breadth-first search.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
