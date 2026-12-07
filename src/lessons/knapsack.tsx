import type { Lesson, SimulationProps } from "./types";
import type { BoardCell } from "../components/iso/grid-board";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { cellAt } from "../components/iso/layout";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { GridBoard } from "../components/iso/grid-board";

type Item = { name: string; weight: number; value: number };

type Input = { items: Item[]; capacity: number };

type Phase = "start" | "fill" | "trace" | "done";

type Choice = "take" | "leave" | "no-fit";

type Frame = {
    /** best[row][capacity]; row 0 is "no items", row i allows the first i items. */
    best: (number | null)[][];
    phase: Phase;
    cell: [number, number] | null;
    choice: Choice | null;
    /** Cells on the trace-back route. */
    route: [number, number][];
    taken: string[];
};

const GAP = 1.15;

function makeFrames({ items, capacity }: Input): Frame[] {
    const best: (number | null)[][] = [
        Array.from({ length: capacity + 1 }, () => 0),
        ...items.map(() => Array.from({ length: capacity + 1 }, () => null)),
    ];
    const frames: Frame[] = [];
    const route: [number, number][] = [];
    const taken: string[] = [];
    const push = (
        phase: Phase,
        cell: [number, number] | null = null,
        choice: Choice | null = null
    ) =>
        frames.push({
            best: best.map(row => [...row]),
            phase,
            cell,
            choice,
            route: [...route],
            taken: [...taken],
        });

    push("start");
    items.forEach((item, index) => {
        const row = index + 1;
        for (let room = 0; room <= capacity; room += 1) {
            const leave = best[row - 1][room] as number;
            if (item.weight > room) {
                best[row][room] = leave;
                push("fill", [row, room], "no-fit");
                continue;
            }
            const take = item.value + (best[row - 1][room - item.weight] as number);
            best[row][room] = Math.max(leave, take);
            push("fill", [row, room], take > leave ? "take" : "leave");
        }
    });
    let room = capacity;
    for (let row = items.length; row > 0; row -= 1) {
        route.push([row, room]);
        if (best[row][room] !== best[row - 1][room]) {
            taken.push(items[row - 1].name);
            push("trace", [row, room], "take");
            room -= items[row - 1].weight;
        } else push("trace", [row, room], "leave");
    }
    route.push([0, room]);
    push("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { items, capacity } = input;
    const [cellRow, cellRoom] = frame.cell ?? [-1, -1];
    const item = cellRow > 0 ? items[cellRow - 1] : null;
    const isFilling = frame.phase === "fill";
    const isRead = (row: number, room: number) =>
        isFilling &&
        row === cellRow - 1 &&
        (room === cellRoom ||
            (frame.choice !== "no-fit" && item && room === cellRoom - item.weight));
    const isOnRoute = (row: number, room: number) =>
        frame.route.some(([routeRow, routeRoom]) => routeRow === row && routeRoom === room);
    const cell = (row: number, room: number): BoardCell => {
        const value = frame.best[row][room];
        if (value === null) return { tone: "ghost" };
        let tone: BoardCell["tone"] = "plain";
        if (isRead(row, room)) tone = "tint";
        if (isOnRoute(row, room)) tone = "good";
        if (row === cellRow && room === cellRoom) tone = "hot";
        return { label: value, h: 0.2 + value * 0.22, tone };
    };
    let text: string | null = null;
    if (isFilling && item) {
        const leave = frame.best[cellRow - 1][cellRoom] as number;
        if (frame.choice === "no-fit") text = `${item.name} is too heavy: keep ${leave}`;
        else {
            const take = item.value + (frame.best[cellRow - 1][cellRoom - item.weight] as number);
            text = `leave ${leave} or take ${take}`;
        }
    }
    if (frame.phase === "trace" && item)
        text = frame.choice === "take" ? `${item.name} was taken` : `${item.name} was left`;
    if (frame.phase === "done") text = `pack ${frame.taken.slice().reverse().join(" + ")}`;
    const [focusX, focusY] = frame.cell
        ? cellAt(cellRow, cellRoom, GAP)
        : cellAt(items.length, capacity, GAP);

    return (
        <Stage
            label="Knapsack table: best value for each capacity"
            caption={`bag holds ${capacity}`}
        >
            <GridBoard
                rows={items.length + 1}
                columns={capacity + 1}
                gap={GAP}
                cell={cell}
                columnLabels={Array.from({ length: capacity + 1 }, (_, room) => String(room))}
                rowLabels={[
                    "no items",
                    ...items.map((_, index) =>
                        items
                            .slice(0, index + 1)
                            .map(entry => entry.name)
                            .join(" ")
                    ),
                ]}
            />
            {text ? (
                <Tag at={[focusX + 0.5, focusY + 0.5, 1]} text={text} offset={[70, -70]} isAccent />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const best = frame.best[input.items.length][input.capacity];
    return (
        <SidePanel
            title="The items"
            badge={best === null ? `bag holds ${input.capacity}` : `best ${best}`}
            isHighlighted={panel === "items"}
        >
            {input.items.map((item, index) => (
                <StatRow
                    key={item.name}
                    label={item.name}
                    hint={`weight ${item.weight}`}
                    value={`value ${item.value}`}
                    isActive={frame.taken.includes(item.name) || frame.cell?.[0] === index + 1}
                />
            ))}
            <p className="muted">
                {frame.taken.length > 0
                    ? `Taken: ${frame.taken.slice().reverse().join(", ")}`
                    : "Each item can be packed once, or not at all."}
            </p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    fill: [3, 4, 5, 6],
    trace: [7, 8],
    done: [7],
};

const DEFAULT_INPUT: Input = {
    items: [
        { name: "A", weight: 2, value: 3 },
        { name: "B", weight: 3, value: 4 },
        { name: "C", weight: 4, value: 5 },
    ],
    capacity: 5,
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "knapsack");
const filled = (row: number, room: number) =>
    at(frame => frame.phase === "fill" && frame.cell?.[0] === row && frame.cell[1] === room);

export const knapsack: Lesson<Input, Frame> = {
    id: "knapsack",
    pseudocode: [
        "best[0][c] = 0 for every capacity c",
        "for each item i (weight w, value v):",
        "    for c in 0 .. capacity:",
        "        leave = best[i - 1][c]",
        "        take = v + best[i - 1][c - w]   # if w <= c",
        "        best[i][c] = max(leave, take)",
        "trace back from best[n][capacity]:",
        "    if it differs from the cell above: item i was taken",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "What to pack",
            short: "The task",
            kind: "problem",
            frame: 0,
            panel: "items",
            body: (
                <p>
                    A bag holds weight 5. Item A weighs 2 and is worth 3, B weighs 3 and is worth 4,
                    C weighs 4 and is worth 5. Which items give the most value without going over?
                    Each row of the table allows one more item, each column is a bag size.
                </p>
            ),
        },
        {
            title: "One item",
            short: "Row A",
            kind: "step",
            badge: "Fill",
            frame: filled(1, 5),
            body: (
                <p>
                    With only A allowed, a bag smaller than 2 holds nothing, and any bag of 2 or
                    more holds A for a value of <strong>3</strong>.
                </p>
            ),
        },
        {
            title: "Take it or leave it",
            short: "Decide",
            kind: "step",
            badge: "Decision",
            frame: filled(2, 5),
            body: (
                <>
                    <p>
                        Now B is allowed, with a bag of 5. <strong>Leave</strong> B: the best is the
                        cell above, 3. <strong>Take</strong> B: its 4, plus the best for the 2 units
                        of room left, from the row above: 4 + 3 = 7.
                    </p>
                    <p>Keep the bigger one, 7. Every cell makes this same choice.</p>
                </>
            ),
        },
        {
            title: "The last row",
            short: "Row C",
            kind: "step",
            badge: "Fill",
            frame: filled(3, 5),
            body: (
                <p>
                    Row C follows the same rule. C fits in a bag of 4 for 5, which beats 4. In a bag
                    of 5, taking C leaves room 1, worth 0, so 5 loses to the 7 from above.
                </p>
            ),
            note: {
                label: "NOTICE",
                text: "Each cell only reads the row above, so the table could be filled with two rows of memory.",
            },
        },
        {
            title: "Which items, though?",
            short: "Trace back",
            kind: "step",
            badge: "Trace back",
            frame: at(frame => frame.phase === "trace" && frame.taken.length === 2),
            panel: "items",
            body: (
                <p>
                    Start at the bottom-right cell, 7. It equals the cell above, so C was not
                    needed. One row up it differs, so B was taken: step left by B's weight, 3, to
                    the A row, where A was taken too.
                </p>
            ),
        },
        {
            title: "What it cost",
            short: "Cost",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "items",
            body: (
                <p>
                    Pack <strong>A + B</strong> for a value of 7. We filled 4 × 6 cells with one
                    comparison each, instead of trying all 2³ ways to choose items.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(n × W) for n items and capacity W. Fast when W is small; huge capacities make the table huge.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
