import type { Link } from "./graph-tools";
import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { isLink, linkName, nodeTop, spot } from "./graph-tools";

type Input = { places: Record<string, [number, number]>; links: Link[] };

type Phase = "start" | "sorted" | "take" | "skip" | "done";

type Status = "waiting" | "taken" | "skipped" | "unneeded";

type Frame = {
    phase: Phase;
    /** Links from cheapest to dearest. */
    order: Link[];
    status: Status[];
    /** Index in `order` of the link being looked at, or -1. */
    current: number;
    total: number;
};

function makeFrames({ places, links }: Input): Frame[] {
    const names = Object.keys(places);
    const order = [...links].sort((a, b) => (a.weight ?? 1) - (b.weight ?? 1));
    const status: Status[] = order.map(() => "waiting");
    const root: Record<string, string> = {};
    for (const name of names) root[name] = name;
    const findRoot = (node: string): string => (root[node] === node ? node : findRoot(root[node]));
    const frames: Frame[] = [];
    let total = 0;
    let taken = 0;
    const add = (phase: Phase, current = -1) =>
        frames.push({ phase, order, status: [...status], current, total });

    add("start");
    add("sorted");
    for (let index = 0; index < order.length; index += 1) {
        if (taken === names.length - 1) {
            status[index] = "unneeded";
            continue;
        }
        const link = order[index];
        const fromRoot = findRoot(link.from);
        const toRoot = findRoot(link.to);
        if (fromRoot === toRoot) {
            status[index] = "skipped";
            add("skip", index);
            continue;
        }
        root[fromRoot] = toRoot;
        status[index] = "taken";
        total += link.weight ?? 1;
        taken += 1;
        add("take", index);
    }
    add("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const statusOf = (link: Link) =>
        frame.status[frame.order.findIndex(item => isLink(item, link.from, link.to))];
    const current = frame.current >= 0 ? frame.order[frame.current] : null;
    const touched = new Set(
        frame.order
            .filter((_, index) => frame.status[index] === "taken")
            .flatMap(link => [link.from, link.to])
    );
    const nodes = Object.keys(input.places).map(name => {
        let tone: BlockTone = touched.has(name) ? "good" : "plain";
        if (current && (current.from === name || current.to === name))
            tone = frame.phase === "skip" ? "dark" : "hot";
        return { id: name, at: spot(input.places[name]), label: name, tone };
    });
    const edges = input.links.map(link => {
        const status = statusOf(link);
        return {
            from: link.from,
            to: link.to,
            label: String(link.weight),
            isActive: status === "taken",
            isFaded: status === "skipped" || status === "unneeded",
        };
    });
    let message = "";
    if (frame.phase === "sorted") message = "cheapest edge first";
    if (frame.phase === "take" && current)
        message = `take ${linkName(current)} (${current.weight})`;
    if (frame.phase === "skip" && current) message = `${linkName(current)} would close a loop`;
    if (frame.phase === "done") message = `total ${frame.total}`;
    const focus = current?.to ?? Object.keys(input.places).sort()[0];

    return (
        <Stage
            label="Joining every node with the cheapest set of edges"
            caption="Kruskal's algorithm"
        >
            <NodeGraph nodes={nodes} edges={edges} />
            {message ? (
                <Tag
                    at={nodeTop(spot(input.places[focus]))}
                    text={message}
                    offset={[70, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

const STATE_OF: Record<Status, CellState | null> = {
    waiting: null,
    taken: "good",
    skipped: "dead",
    unneeded: "dead",
};

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const taken = frame.status.filter(status => status === "taken").length;
    const needed = Object.keys(input.places).length - 1;
    return (
        <SidePanel
            title="Kruskal’s algorithm"
            badge={`${taken} of ${needed} edges`}
            isHighlighted={panel === "edges"}
        >
            <CellRow
                label="Edges, cheapest first"
                cells={frame.order.map((link, index) => ({
                    key: linkName(link),
                    label: `${linkName(link)} ${link.weight}`,
                    state: index === frame.current ? "hot" : STATE_OF[frame.status[index]],
                }))}
            />
            <StatRow label="Total cost" value={frame.total} tickOn={frame.total} isActive />
            <p className="muted">
                A tree on {needed + 1} nodes always has {needed} edges.
            </p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    sorted: [1],
    take: [2, 3, 4],
    skip: [2, 3],
    done: [5],
};

const DEFAULT_INPUT: Input = {
    places: { A: [0, 1], B: [1.3, 0], C: [1.3, 2], D: [2.6, 2], E: [2.6, 0] },
    links: [
        { from: "A", to: "B", weight: 1 },
        { from: "D", to: "E", weight: 1 },
        { from: "B", to: "C", weight: 2 },
        { from: "A", to: "C", weight: 3 },
        { from: "C", to: "D", weight: 4 },
        { from: "B", to: "E", weight: 7 },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "minimum-spanning-trees");
const isTake = (frame: Frame, from: string, to: string) =>
    frame.phase === "take" && isLink(frame.order[frame.current], from, to);

export const minimumSpanningTrees: Lesson<Input, Frame> = {
    id: "minimum-spanning-trees",
    pseudocode: [
        "sort edges from cheapest to dearest",
        "for edge (u, v) in edges:",
        "    if u and v are in different groups:",
        "        take edge; union(u, v)",
        "return the edges taken",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Connect everything, cheaply",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Five towns, and each possible cable has a price. Pick cables so every town is
                    connected, directly or not, for the lowest total. The answer is a{" "}
                    <strong>minimum spanning tree</strong>: no loops, since a loop always has a
                    cable to spare.
                </p>
            ),
        },
        {
            title: "Cheapest edge first",
            short: "Cheapest",
            kind: "step",
            frame: at(frame => isTake(frame, "A", "B")),
            panel: "edges",
            body: (
                <p>
                    <strong>Kruskal's algorithm</strong> sorts every edge by price and walks the
                    list from the cheapest. A–B costs 1, the least of all, so take it.
                </p>
            ),
        },
        {
            title: "Keep taking the cheapest",
            short: "Keep going",
            kind: "step",
            frame: at(frame => isTake(frame, "B", "C")),
            body: (
                <p>
                    D–E also costs 1: take it. B–C costs 2 and joins C to the A–B group: take it.
                    The taken edges may form separate pieces for a while.
                </p>
            ),
        },
        {
            title: "Skip anything that closes a loop",
            short: "Skip",
            kind: "step",
            frame: at(frame => frame.phase === "skip"),
            panel: "edges",
            body: (
                <p>
                    A–C costs 3, but A and C are already connected through B. Taking it would close
                    a loop and add cost for nothing. Union-find spots this: A and C have the same
                    root.
                </p>
            ),
        },
        {
            title: "The cheapest network",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "edges",
            body: (
                <p>
                    C–D costs 4 and joins the two pieces. That makes four edges for five towns, so
                    the tree is done and B–E is never needed. Total cost: 8.
                </p>
            ),
            note: {
                label: "COST",
                text: "Sorting dominates: O(E log E). The loop checks with union-find are almost free.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
