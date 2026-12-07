import type { Link } from "./graph-tools";
import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { FloorPoint } from "../components/iso/layout";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";
import { GridBoard } from "../components/iso/grid-board";

type Input = { places: Record<string, [number, number]>; links: Link[] };

type Phase = "start" | "via" | "done";

type Frame = {
    phase: Phase;
    /** table[from][to]: shortest length found so far. */
    table: number[][];
    /** Index of the newest town allowed as a stopover, or -1. */
    stop: number;
    /** Cells lowered by the newest stopover. */
    changed: [number, number][];
    improvements: number;
};

const CELL_GAP = 1.15;
const GRAPH_ORIGIN: FloorPoint = [-6.8, 0.4];

const show = (value: number) => (value === Infinity ? "∞" : String(value));

function makeFrames({ places, links }: Input): Frame[] {
    const names = Object.keys(places).sort();
    const size = names.length;
    const table = names.map((from, row) =>
        names.map((to, column) => {
            if (row === column) return 0;
            const link = links.find(item => item.from === from && item.to === to);
            return link ? (link.weight ?? 1) : Infinity;
        })
    );
    const frames: Frame[] = [];
    let improvements = 0;
    const add = (phase: Phase, stop: number, changed: [number, number][] = []) =>
        frames.push({
            phase,
            table: table.map(row => [...row]),
            stop,
            changed,
            improvements,
        });

    add("start", -1);
    for (let stop = 0; stop < size; stop += 1) {
        const changed: [number, number][] = [];
        for (let from = 0; from < size; from += 1)
            for (let to = 0; to < size; to += 1) {
                const through = table[from][stop] + table[stop][to];
                if (through < table[from][to]) {
                    table[from][to] = through;
                    changed.push([from, to]);
                    improvements += 1;
                }
            }
        add("via", stop, changed);
    }
    add("done", -1);
    return frames;
}

function graphSpot(place: [number, number]): FloorPoint {
    return [GRAPH_ORIGIN[0] + place[0] * 2.2, GRAPH_ORIGIN[1] + place[1] * 2.2];
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const names = Object.keys(input.places).sort();
    const stopName = frame.stop >= 0 ? names[frame.stop] : null;
    const isChanged = (row: number, column: number) =>
        frame.changed.some(([from, to]) => from === row && to === column);
    const nodes = names.map(name => ({
        id: name,
        at: graphSpot(input.places[name]),
        label: name,
        tone: (name === stopName ? "hot" : "plain") as BlockTone,
    }));
    const edges = input.links.map(link => ({
        from: link.from,
        to: link.to,
        isDirected: true,
        label: String(link.weight),
        isActive: link.from === stopName || link.to === stopName,
    }));

    return (
        <Stage
            label="A table of shortest distances between every pair"
            caption="row = from, column = to"
        >
            <NodeGraph nodes={nodes} edges={edges} size={1} />
            <FloorText at={[(names.length * CELL_GAP) / 2, -1.3, 0]} text="to →" size={13} />
            <FloorText at={[-1.4, (names.length * CELL_GAP) / 2, 0]} text="from ↓" size={13} />
            <GridBoard
                rows={names.length}
                columns={names.length}
                columnLabels={names}
                rowLabels={names}
                cell={(row, column) => {
                    const value = frame.table[row][column];
                    let tone: BlockTone = value === Infinity ? "faded" : "plain";
                    if (row === frame.stop || column === frame.stop) tone = "tint";
                    if (row === column) tone = "ghost";
                    if (isChanged(row, column)) return { label: show(value), tone: "hot", h: 0.5 };
                    return { label: show(value), tone };
                }}
            />
            {stopName ? (
                <Tag
                    at={[frame.stop * CELL_GAP + 0.5, 0, 0.2]}
                    text={`stopover ${stopName}: ${countLabel(frame.changed.length, "cell")} lowered`}
                    offset={[60, -70]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const names = Object.keys(input.places).sort();
    const allowed = frame.phase === "done" ? names : names.slice(0, frame.stop + 1);
    return (
        <SidePanel
            title="The search"
            badge={countLabel(frame.improvements, "improvement")}
            isHighlighted={panel === "search"}
        >
            <StatRow label="Stopovers allowed" value={allowed.join(" ") || "none"} isActive />
            {frame.changed.map(([from, to]) => (
                <StatRow
                    key={`${from}${to}`}
                    label={`${names[from]} → ${names[to]}`}
                    hint={`through ${names[frame.stop]}`}
                    value={show(frame.table[from][to])}
                />
            ))}
            <p className="muted">
                A cell changes when going through the new stopover beats the best route so far.
            </p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    via: [2, 3, 4, 5, 6],
    done: [7],
};

const DEFAULT_INPUT: Input = {
    places: { A: [0, 0], B: [1, 0], C: [1, 1], D: [0, 1] },
    links: [
        { from: "A", to: "B", weight: 2 },
        { from: "B", to: "C", weight: 3 },
        { from: "C", to: "D", weight: 1 },
        { from: "D", to: "A", weight: 5 },
        { from: "A", to: "C", weight: 7 },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "floyd-warshall");

export const floydWarshall: Lesson<Input, Frame> = {
    id: "floyd-warshall",
    pseudocode: [
        "dist = direct road lengths, ∞ where none",
        "for k in towns:            # new stopover",
        "    for i in towns:",
        "        for j in towns:",
        "            if dist[i][k] + dist[k][j] < dist[i][j]:",
        "                dist[i][j] = dist[i][k] + dist[k][j]",
        "return dist",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Every pair at once",
            short: "Problem",
            kind: "problem",
            frame: at(frame => frame.phase === "start"),
            panel: "search",
            body: (
                <p>
                    We want the shortest distance from <em>every</em> town to every other town. The
                    table starts with the direct one-way roads only. Where there is no road, the
                    entry is ∞.
                </p>
            ),
        },
        {
            title: "Allow one stopover",
            short: "Via A",
            kind: "step",
            frame: at(frame => frame.phase === "via" && frame.stop === 0),
            body: (
                <p>
                    Now routes may pass through A. D → A → B costs 5 + 2 = 7, so D → B drops from ∞
                    to 7. D → C becomes 12 the same way.
                </p>
            ),
        },
        {
            title: "Then a second",
            short: "Via B",
            kind: "step",
            frame: at(frame => frame.phase === "via" && frame.stop === 1),
            body: (
                <p>
                    Allow B as well. A → B → C costs 2 + 3 = 5, beating the direct road of 7. D → C
                    improves to 10, using the D → B entry found a moment ago.
                </p>
            ),
        },
        {
            title: "And a third",
            short: "Via C",
            kind: "step",
            frame: at(frame => frame.phase === "via" && frame.stop === 2),
            body: (
                <p>
                    Through C, A reaches D for 5 + 1 = 6 and B reaches D for 3 + 1 = 4. Each entry
                    only ever goes down.
                </p>
            ),
        },
        {
            title: "The last town fills the table",
            short: "Via D",
            kind: "step",
            frame: at(frame => frame.phase === "via" && frame.stop === 3),
            panel: "search",
            body: (
                <p>
                    With D allowed, the last gaps close: B → A is 9, C → A is 6 and C → B is 8.
                    Every route may now stop anywhere, so every entry is the true shortest distance.
                </p>
            ),
        },
        {
            title: "Three loops",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    The whole algorithm is three nested loops over the towns: the stopover outside,
                    then every start and every end. It also works with negative roads, as long as no
                    loop has a negative total.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(V³) time and O(V²) space: good for small, dense graphs.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
