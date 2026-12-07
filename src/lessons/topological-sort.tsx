import type { Link } from "./graph-tools";
import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { FloorPoint } from "../components/iso/layout";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";
import { GRAPH_NODE, neighboursOf, nodeTop, spot } from "./graph-tools";

type Input = { places: Record<string, [number, number]>; links: Link[] };

type Phase = "start" | "count" | "take" | "lower" | "done";

type Frame = {
    phase: Phase;
    /** Unfinished tasks each node still waits for. Empty before counting. */
    waiting: Record<string, number>;
    ready: string[];
    order: string[];
    current: string | null;
    edge: [string, string] | null;
    isFreed: boolean;
};

function makeFrames({ places, links }: Input): Frame[] {
    const frames: Frame[] = [];
    const waiting: Record<string, number> = {};
    const ready: string[] = [];
    const order: string[] = [];
    const add = (
        phase: Phase,
        current: string | null = null,
        edge: [string, string] | null = null,
        isFreed = false
    ) =>
        frames.push({
            phase,
            waiting: { ...waiting },
            ready: [...ready],
            order: [...order],
            current,
            edge,
            isFreed,
        });

    add("start");
    const names = Object.keys(places).sort();
    for (const name of names) waiting[name] = links.filter(link => link.to === name).length;
    ready.push(...names.filter(name => waiting[name] === 0));
    add("count");
    while (ready.length > 0) {
        const node = ready.shift() as string;
        order.push(node);
        add("take", node);
        for (const next of neighboursOf(links, node, true)) {
            waiting[next] -= 1;
            const isFreed = waiting[next] === 0;
            if (isFreed) {
                ready.push(next);
                ready.sort();
            }
            add("lower", node, [node, next], isFreed);
        }
    }
    add("done");
    return frames;
}

/** Where a node stands: its place in the graph, or its slot in the finished line. */
function placeOf(input: Input, frame: Frame, name: string): FloorPoint {
    if (frame.phase !== "done") return spot(input.places[name]);
    const index = frame.order.indexOf(name);
    return [index * 2, index % 2 === 0 ? 0 : 1];
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const nodes = Object.keys(input.places).map(name => {
        let tone: BlockTone = "plain";
        if (frame.ready.includes(name)) tone = "tint";
        if (frame.order.includes(name)) tone = "good";
        if (name === frame.current) tone = "hot";
        if (frame.isFreed && frame.edge?.[1] === name) tone = "hot";
        return { id: name, at: placeOf(input, frame, name), label: name, tone };
    });
    const edges = input.links.map(link => ({
        from: link.from,
        to: link.to,
        isDirected: true,
        isActive: frame.edge?.[0] === link.from && frame.edge?.[1] === link.to,
        isFaded:
            frame.order.includes(link.from) &&
            frame.phase !== "done" &&
            frame.edge?.[0] !== link.from,
    }));
    const hasCounts = Object.keys(frame.waiting).length > 0 && frame.phase !== "done";
    let message = "";
    if (frame.phase === "take") message = `do ${frame.current}`;
    if (frame.phase === "lower" && frame.edge)
        message = frame.isFreed
            ? `${frame.edge[1]} is free to start`
            : `${frame.edge[1]} waits for ${frame.waiting[frame.edge[1]]} more`;
    const focus = frame.edge?.[1] ?? frame.current;

    return (
        <Stage label="Tasks and the tasks they wait for" caption="arrow = must come first">
            <NodeGraph nodes={nodes} edges={edges} />
            {hasCounts
                ? Object.keys(input.places).map(name => {
                      const [x, y] = placeOf(input, frame, name);
                      return (
                          <FloorText
                              key={name}
                              at={[x + GRAPH_NODE / 2, y + GRAPH_NODE + 0.45, 0]}
                              text={`waits ${frame.waiting[name]}`}
                              size={12}
                              isAccent={name === focus}
                          />
                      );
                  })
                : null}
            {message && focus ? (
                <Tag
                    at={nodeTop(placeOf(input, frame, focus))}
                    text={message}
                    offset={[70, -60]}
                    isAccent
                />
            ) : null}
            {frame.phase === "done" ? (
                <Tag
                    at={nodeTop(placeOf(input, frame, frame.order[0]))}
                    text="every arrow points right"
                    offset={[60, -70]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="The order"
            badge={`${frame.order.length} done`}
            isHighlighted={panel === "order"}
        >
            <CellRow
                label="Done so far"
                cells={frame.order.map(name => ({
                    key: name,
                    label: name,
                    state: name === frame.current ? "hot" : "good",
                }))}
                emptyLabel="none yet"
            />
            <StatRow
                label="Ready"
                hint="waiting for nothing"
                value={frame.ready.join(" ") || "–"}
                isActive
            />
            <p className="muted">A task joins the ready list when its count reaches 0.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    count: [1, 2],
    take: [3, 4, 5],
    lower: [6, 7, 8],
    done: [9],
};

const DEFAULT_INPUT: Input = {
    places: { B: [0, 0], D: [0, 2], A: [1.2, 0.6], C: [1.2, 2.4], F: [2.4, 1.5], E: [3.6, 1.5] },
    links: [
        { from: "B", to: "A" },
        { from: "D", to: "A" },
        { from: "A", to: "F" },
        { from: "D", to: "C" },
        { from: "C", to: "F" },
        { from: "F", to: "E" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "topological-sort");

export const topologicalSort: Lesson<Input, Frame> = {
    id: "topological-sort",
    pseudocode: [
        "count arrows into each node",
        "ready = nodes with count 0",
        "while ready is not empty:",
        "    node = ready.pop_front()",
        "    order.append(node)",
        "    for next in arrows out of node:",
        "        count[next] = count[next] - 1",
        "        if count[next] == 0: ready.push(next)",
        "return order",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "What must come first",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Six tasks, and an arrow means "do this before that". Socks before shoes, walls
                    before roof. We want an order to do them all where nothing starts before the
                    tasks it depends on.
                </p>
            ),
        },
        {
            title: "Count what each waits for",
            short: "Count",
            kind: "step",
            badge: "Setup",
            frame: at(frame => frame.phase === "count"),
            panel: "order",
            body: (
                <p>
                    For every task, count the arrows pointing into it. B and D wait for nothing, so
                    they are <strong>ready</strong>. A and F each wait for two tasks.
                </p>
            ),
        },
        {
            title: "Do one that is ready",
            short: "Do B",
            kind: "step",
            frame: at(frame => frame.phase === "take" && frame.current === "B"),
            body: (
                <p>
                    Take B from the ready list and put it first in the order. Nothing it points to
                    can start yet, but they are one step closer.
                </p>
            ),
        },
        {
            title: "Finishing frees others",
            short: "Free A",
            kind: "step",
            frame: at(frame => frame.phase === "lower" && frame.isFreed && frame.edge?.[1] === "A"),
            body: (
                <p>
                    Doing D lowers the counts of A and C. A was waiting for B and D; both are done,
                    so its count hits 0 and it joins the ready list.
                </p>
            ),
        },
        {
            title: "Keep going",
            short: "Keep going",
            kind: "step",
            frame: at(frame => frame.phase === "take" && frame.current === "F"),
            panel: "order",
            body: (
                <p>
                    The same two moves repeat: take a ready task, lower the counts it points to. A
                    and C are done, which frees F, and F will free E.
                </p>
            ),
        },
        {
            title: "Every arrow points forwards",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    B, D, A, C, F, E. Laid out in this order, every arrow points to the right, so
                    every task comes after what it needs.
                </p>
            ),
            note: {
                label: "COST",
                text: "Each task is taken once and each arrow lowers one count: O(V + E). If tasks are left over, there is a cycle.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
