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

type Phase = "start" | "visit" | "backtrack" | "done";

type Frame = {
    phase: Phase;
    /** Node the search is standing on. */
    current: string | null;
    /** The way back to the start: the call stack, bottom first. */
    path: string[];
    visited: string[];
    finished: string[];
    /** The node just left behind, on a backtrack. */
    left: string | null;
    parent: Record<string, string>;
};

function makeFrames({ links, start }: Input): Frame[] {
    const frames: Frame[] = [];
    const path: string[] = [];
    const visited: string[] = [];
    const finished: string[] = [];
    const parent: Record<string, string> = {};
    const add = (phase: Phase, left: string | null = null) =>
        frames.push({
            phase,
            current: path[path.length - 1] ?? null,
            path: [...path],
            visited: [...visited],
            finished: [...finished],
            left,
            parent: { ...parent },
        });
    const visit = (node: string) => {
        visited.push(node);
        path.push(node);
        add("visit");
        for (const next of neighboursOf(links, node)) {
            if (visited.includes(next)) continue;
            parent[next] = node;
            visit(next);
        }
        path.pop();
        finished.push(node);
        add("backtrack", node);
    };

    add("start");
    visit(start);
    add("done");
    return frames;
}

/** Edges on the search tree's path from the start to `name`. */
function hopsTo(frame: Frame, name: string): number {
    let hops = 0;
    for (let node = name; frame.parent[node]; node = frame.parent[node]) hops += 1;
    return hops;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const nodes = Object.keys(input.places).map(name => {
        let tone: BlockTone = "plain";
        if (frame.finished.includes(name)) tone = "good";
        if (frame.path.includes(name)) tone = "tint";
        if (name === frame.current) tone = "hot";
        if (frame.phase === "done") tone = name === "C" || name === input.start ? "hot" : "good";
        return {
            id: name,
            at: spot(input.places[name]),
            label: name,
            tone,
            z: name === frame.current ? 0.4 : 0,
        };
    });
    const isTree = (link: Link) =>
        frame.parent[link.to] === link.from || frame.parent[link.from] === link.to;
    const onPath = (link: Link) => {
        const from = frame.path.indexOf(link.from);
        const to = frame.path.indexOf(link.to);
        return from >= 0 && to >= 0 && Math.abs(from - to) === 1;
    };
    const edges = input.links.map(link => ({
        from: link.from,
        to: link.to,
        isActive: onPath(link) || (frame.phase === "done" && isTree(link)),
        isFaded: frame.phase === "done" && !isTree(link),
    }));
    let message = "";
    if (frame.phase === "visit") message = `go to ${frame.current}`;
    if (frame.phase === "backtrack" && frame.left)
        message = frame.current ? `${frame.left} done: back to ${frame.current}` : "all done";
    const focus = frame.left ?? frame.current;

    return (
        <Stage label="Depth-first search on a graph" caption={`start at ${input.start}`}>
            <NodeGraph nodes={nodes} edges={edges} />
            {message && focus ? (
                <Tag
                    at={nodeTop(spot(input.places[focus]))}
                    text={message}
                    offset={[70, -60]}
                    isAccent
                />
            ) : null}
            {frame.phase === "done" ? (
                <Tag
                    at={nodeTop(spot(input.places.C))}
                    text={`reached C in ${hopsTo(frame, "C")} hops, not 1`}
                    offset={[-90, 60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="Where it has been"
            badge={`depth ${Math.max(frame.path.length - 1, 0)}`}
            isHighlighted={panel === "path"}
        >
            <CellRow
                label="The way back"
                cells={frame.path.map((name, index) => ({
                    key: name,
                    label: name,
                    state: index === frame.path.length - 1 ? "hot" : "live",
                }))}
                emptyLabel="empty"
            />
            <StatRow label="Visit order" value={frame.visited.join(" ") || "–"} />
            <StatRow label="Finished" value={frame.finished.join(" ") || "–"} isActive />
            <p className="muted">The way back is a stack: the newest node is the first to leave.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    visit: [2],
    backtrack: [6],
    done: [6],
};

const DEFAULT_INPUT: Input = {
    places: { A: [0, 1], B: [1, 0], C: [1, 2], D: [2, 0], E: [2, 1], F: [2, 2] },
    links: [
        { from: "A", to: "B" },
        { from: "A", to: "C" },
        { from: "B", to: "D" },
        { from: "B", to: "E" },
        { from: "E", to: "F" },
        { from: "F", to: "C" },
    ],
    start: "A",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "depth-first-search");

export const depthFirstSearch: Lesson<Input, Frame> = {
    id: "depth-first-search",
    pseudocode: [
        "dfs(node):",
        "    mark node as visited",
        "    for next in neighbours(node):",
        "        if next is not visited:",
        "            dfs(next)",
        "    # no new roads: return to the caller",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "As far as it goes",
            short: "Idea",
            kind: "concept",
            frame: 0,
            body: (
                <p>
                    Explore a maze by always taking a new road while there is one. Only when you hit
                    a dead end do you walk back to the last place with an untried road. That is{" "}
                    <strong>depth-first search</strong>.
                </p>
            ),
        },
        {
            title: "Go deep",
            short: "Go deep",
            kind: "step",
            frame: at(frame => frame.phase === "visit" && frame.current === "D"),
            panel: "path",
            body: (
                <p>
                    From A take the first road, to B. From B take its first new road, to D. The
                    search keeps going forward and remembers the way back: A, B, D.
                </p>
            ),
        },
        {
            title: "Dead end: back up",
            short: "Back up",
            kind: "step",
            frame: at(frame => frame.phase === "backtrack" && frame.left === "D"),
            body: (
                <p>
                    D has no road to a new node. It is finished, so the search steps back to B and
                    tries B's next road.
                </p>
            ),
        },
        {
            title: "Deep again",
            short: "Deep again",
            kind: "step",
            frame: at(frame => frame.phase === "visit" && frame.current === "C"),
            panel: "path",
            body: (
                <p>
                    From B the search dives again: E, then F, then C. The way back is now five nodes
                    long.
                </p>
            ),
        },
        {
            title: "Unwind",
            short: "Unwind",
            kind: "step",
            frame: at(frame => frame.phase === "backtrack" && frame.left === "B"),
            body: (
                <p>
                    C's roads lead only to seen nodes, so C, F, E and B finish one after another as
                    the search walks back toward A. Every node was reached.
                </p>
            ),
            note: {
                label: "COST",
                text: "Each node is visited once and each edge looked at from both ends: O(V + E).",
                tone: "scale",
            },
        },
        {
            title: "A way, not the best way",
            short: "Compare",
            kind: "result",
            badge: "Compare",
            frame: TOUR.length - 1,
            body: (
                <p>
                    DFS reached C through B, E and F, though a direct road from A exists. It finds{" "}
                    <em>a</em> path, not the shortest one.
                </p>
            ),
            note: {
                label: "RULE OF THUMB",
                text: "Use BFS for fewest hops. Use DFS to visit everything, find cycles, or order tasks.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
