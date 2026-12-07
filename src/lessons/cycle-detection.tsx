import type { Link } from "./graph-tools";
import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { neighboursOf, nodeTop, spot } from "./graph-tools";

type Input = { places: Record<string, [number, number]>; links: Link[]; start: string };

type Phase = "start" | "visit" | "finish" | "skip" | "cycle" | "done";

type Frame = {
    phase: Phase;
    /** Nodes on the current path from the start, in order. */
    path: string[];
    finished: string[];
    current: string | null;
    edge: [string, string] | null;
    /** The loop found, start to end, once there is one. */
    cycle: string[] | null;
};

function makeFrames({ links, start }: Input): Frame[] {
    const frames: Frame[] = [];
    const path: string[] = [];
    const finished: string[] = [];
    let cycle: string[] | null = null;
    const add = (phase: Phase, current: string | null, edge: [string, string] | null = null) =>
        frames.push({
            phase,
            path: [...path],
            finished: [...finished],
            current,
            edge,
            cycle: cycle && [...cycle],
        });
    const visit = (node: string): boolean => {
        path.push(node);
        add("visit", node);
        for (const next of neighboursOf(links, node, true)) {
            if (path.includes(next)) {
                cycle = [...path.slice(path.indexOf(next)), next];
                add("cycle", node, [node, next]);
                return true;
            }
            if (finished.includes(next)) {
                add("skip", node, [node, next]);
                continue;
            }
            if (visit(next)) return true;
        }
        path.pop();
        finished.push(node);
        add("finish", node);
        return false;
    };

    add("start", null);
    visit(start);
    add("done", null, frames[frames.length - 1].edge);
    return frames;
}

function isOnCycle(cycle: string[] | null, from: string, to: string): boolean {
    if (!cycle) return false;
    return cycle.some((node, index) => node === from && cycle[index + 1] === to);
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const nodes = Object.keys(input.places).map(name => {
        let tone: BlockTone = "plain";
        if (frame.finished.includes(name)) tone = "good";
        if (frame.path.includes(name)) tone = "tint";
        if (name === frame.current) tone = "hot";
        if (frame.cycle?.includes(name)) tone = "hot";
        return { id: name, at: spot(input.places[name]), label: name, tone };
    });
    const edges = input.links.map(link => {
        const isEdge = frame.edge?.[0] === link.from && frame.edge?.[1] === link.to;
        const onPath =
            frame.path.indexOf(link.to) === frame.path.indexOf(link.from) + 1 &&
            frame.path.includes(link.from);
        return {
            from: link.from,
            to: link.to,
            isDirected: true,
            isActive: isEdge || onPath || isOnCycle(frame.cycle, link.from, link.to),
        };
    });
    let message = "";
    if (frame.phase === "visit") message = `on the path: ${frame.path.join(" → ")}`;
    if (frame.phase === "finish") message = `${frame.current}: no way on, done`;
    if (frame.phase === "skip" && frame.edge) message = `${frame.edge[1]} is done: no loop`;
    if (frame.phase === "cycle" && frame.edge) message = `${frame.edge[1]} is on the path!`;
    if (frame.phase === "done" && frame.cycle) message = `loop: ${frame.cycle.join(" → ")}`;
    const focus = frame.edge?.[1] ?? frame.current;

    return (
        <Stage label="Looking for a loop in a one-way graph" caption="arrows are one-way">
            <NodeGraph nodes={nodes} edges={edges} />
            {message && focus ? (
                <Tag
                    at={nodeTop(spot(input.places[focus]))}
                    text={message}
                    offset={[80, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="The search"
            badge={frame.cycle ? "loop found" : `${frame.path.length} on path`}
            isHighlighted={panel === "search"}
        >
            <CellRow
                label="On the path now"
                cells={frame.path.map(name => ({
                    key: name,
                    label: name,
                    state: frame.cycle?.includes(name) ? "hot" : "live",
                }))}
                emptyLabel="empty"
            />
            <StatRow label="On the path" hint="arrow here = loop" value={frame.path.length} />
            <StatRow
                label="Finished"
                hint="arrow here is fine"
                value={frame.finished.join(" ") || "–"}
                isActive
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    visit: [2],
    cycle: [4, 5],
    skip: [6],
    finish: [8],
    done: [5],
};

const DEFAULT_INPUT: Input = {
    places: { A: [0, 1], B: [1.2, 1], C: [2.4, 0], D: [2.4, 2], E: [1.2, 3] },
    links: [
        { from: "A", to: "B" },
        { from: "B", to: "C" },
        { from: "B", to: "D" },
        { from: "D", to: "C" },
        { from: "D", to: "E" },
        { from: "E", to: "B" },
    ],
    start: "A",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "cycle-detection");

export const cycleDetection: Lesson<Input, Frame> = {
    id: "cycle-detection",
    pseudocode: [
        "has_cycle(node):",
        "    put node on the path",
        "    for next in arrows out of node:",
        "        if next is on the path:",
        "            return true   # an arrow back",
        "        if next is not finished and has_cycle(next):",
        "            return true",
        "    take node off the path; mark it finished",
        "    return false",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Going round in circles",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Tasks that wait on each other, one-way streets, imports between files: if
                    following the arrows can bring you back where you started, there is a{" "}
                    <strong>cycle</strong>. Does this graph have one?
                </p>
            ),
        },
        {
            title: "Remember the way you came",
            short: "The path",
            kind: "step",
            frame: at(frame => frame.phase === "visit" && frame.current === "C"),
            panel: "search",
            body: (
                <p>
                    Run a depth-first search and keep the <strong>current path</strong>: the nodes
                    between the start and where you stand. Right now it is A → B → C.
                </p>
            ),
        },
        {
            title: "A dead end is fine",
            short: "Dead end",
            kind: "step",
            frame: at(frame => frame.phase === "finish" && frame.current === "C"),
            body: (
                <p>
                    C has no arrows out. It leaves the path and is marked finished: no loop can pass
                    through it.
                </p>
            ),
        },
        {
            title: "An arrow back onto the path",
            short: "Found",
            kind: "step",
            badge: "Found",
            frame: at(frame => frame.phase === "cycle"),
            body: (
                <p>
                    The search goes B → D → E. E has an arrow to B, and B is still on the path. So B
                    → D → E → B is a loop.
                </p>
            ),
        },
        {
            title: "Visited is not enough",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "search",
            body: (
                <p>
                    Earlier, D's arrow reached C, a node already visited, and that was <em>not</em>{" "}
                    a loop: C was finished, off the path. Only an arrow to a node still on the path
                    closes a cycle.
                </p>
            ),
            note: {
                label: "COST",
                text: "One depth-first search: O(V + E).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
