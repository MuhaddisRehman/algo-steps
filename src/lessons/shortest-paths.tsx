import type { Link } from "./graph-tools";
import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";
import { GRAPH_NODE, findLink, isLink, neighboursOf, nodeTop, spot } from "./graph-tools";

type Input = { places: Record<string, [number, number]>; links: Link[]; start: string };

type Phase = "intro" | "start" | "settle" | "relax" | "done";

type Frame = {
    phase: Phase;
    distance: Record<string, number>;
    via: Record<string, string>;
    settled: string[];
    current: string | null;
    edge: [string, string] | null;
    isImproved: boolean;
    /** The distance before this relax, to show what changed. */
    previous: number;
};

function makeFrames({ places, links, start }: Input): Frame[] {
    const names = Object.keys(places).sort();
    const frames: Frame[] = [];
    const distance: Record<string, number> = {};
    const via: Record<string, string> = {};
    const settled: string[] = [];
    for (const name of names) distance[name] = name === start ? 0 : Infinity;
    const add = (
        phase: Phase,
        current: string | null = null,
        edge: [string, string] | null = null,
        isImproved = false,
        previous = Infinity
    ) =>
        frames.push({
            phase,
            distance: { ...distance },
            via: { ...via },
            settled: [...settled],
            current,
            edge,
            isImproved,
            previous,
        });

    add("intro");
    add("start");
    while (settled.length < names.length) {
        const open = names.filter(name => !settled.includes(name));
        const node = open.reduce((best, name) => (distance[name] < distance[best] ? name : best));
        if (distance[node] === Infinity) break;
        settled.push(node);
        add("settle", node);
        for (const next of neighboursOf(links, node)) {
            if (settled.includes(next)) continue;
            const weight = findLink(links, node, next)?.weight ?? 1;
            const previous = distance[next];
            const isImproved = distance[node] + weight < previous;
            if (isImproved) {
                distance[next] = distance[node] + weight;
                via[next] = node;
            }
            add("relax", node, [node, next], isImproved, previous);
        }
    }
    add("done");
    return frames;
}

const show = (value: number) => (value === Infinity ? "∞" : String(value));

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const nodes = Object.keys(input.places).map(name => {
        let tone: BlockTone = "plain";
        if (frame.distance[name] !== Infinity && frame.phase !== "intro") tone = "tint";
        if (frame.settled.includes(name)) tone = "good";
        if (name === frame.current) tone = "hot";
        return {
            id: name,
            at: spot(input.places[name]),
            label: name,
            tone,
            z: name === frame.current && frame.phase === "settle" ? 0.4 : 0,
        };
    });
    const edges = input.links.map(link => {
        const isTree = frame.via[link.to] === link.from || frame.via[link.from] === link.to;
        const isEdge = frame.edge !== null && isLink(link, frame.edge[0], frame.edge[1]);
        return {
            from: link.from,
            to: link.to,
            label: String(link.weight),
            isActive: isEdge || (isTree && frame.phase !== "intro"),
        };
    });
    let message = "";
    if (frame.phase === "settle")
        message = `nearest open: ${frame.current} = ${show(frame.distance[frame.current ?? ""])}`;
    if (frame.phase === "relax" && frame.edge) {
        const [from, to] = frame.edge;
        const offer = frame.distance[from] + (findLink(input.links, from, to)?.weight ?? 1);
        message = frame.isImproved
            ? `${to}: ${show(frame.previous)} → ${offer}`
            : `${to}: ${offer} is no better than ${show(frame.previous)}`;
    }
    const focus = frame.edge?.[1] ?? frame.current;

    return (
        <Stage
            label="Cheapest routes from A on a weighted graph"
            caption="numbers are road lengths"
        >
            <NodeGraph nodes={nodes} edges={edges} />
            {frame.phase !== "intro"
                ? Object.keys(input.places).map(name => {
                      const [x, y] = spot(input.places[name]);
                      return (
                          <FloorText
                              key={name}
                              at={[x + GRAPH_NODE / 2, y + GRAPH_NODE + 0.45, 0]}
                              text={`d = ${show(frame.distance[name])}`}
                              size={12}
                              isAccent={name === focus}
                          />
                      );
                  })
                : null}
            {message && focus ? (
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

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title={`Best known distance from ${input.start}`}
            badge={`${frame.settled.length} settled`}
            isHighlighted={panel === "distance"}
        >
            {Object.keys(input.places)
                .sort()
                .map(name => {
                    const isSettled = frame.settled.includes(name);
                    let hint = frame.via[name] ? `via ${frame.via[name]}` : "";
                    if (isSettled) hint = hint ? `${hint} · final` : "final";
                    return (
                        <StatRow
                            key={name}
                            label={name}
                            hint={hint}
                            value={frame.phase === "intro" ? "?" : show(frame.distance[name])}
                            isActive={frame.edge?.[1] === name || frame.current === name}
                            tickOn={frame.distance[name]}
                        />
                    );
                })}
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    intro: [],
    start: [1],
    settle: [2, 3],
    relax: [4, 5, 6],
    done: [7],
};

const DEFAULT_INPUT: Input = {
    places: { A: [0, 1], B: [1.3, 0], C: [1.3, 2], D: [2.6, 1], E: [3.9, 1] },
    links: [
        { from: "A", to: "B", weight: 4 },
        { from: "A", to: "C", weight: 1 },
        { from: "C", to: "B", weight: 2 },
        { from: "B", to: "D", weight: 3 },
        { from: "C", to: "D", weight: 7 },
        { from: "D", to: "E", weight: 1 },
    ],
    start: "A",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "shortest-paths");
const isRelax = (frame: Frame, from: string, to: string) =>
    frame.phase === "relax" && frame.edge?.[0] === from && frame.edge?.[1] === to;

export const shortestPaths: Lesson<Input, Frame> = {
    id: "shortest-paths",
    pseudocode: [
        "dist[start] = 0, every other dist = ∞",
        "while some node is not settled:",
        "    node = unsettled node with the smallest dist",
        "    for next, length in roads from node:",
        "        if dist[node] + length < dist[next]:",
        "            dist[next] = dist[node] + length",
        "return dist",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Not all edges are equal",
            short: "Problem",
            kind: "problem",
            frame: at(frame => frame.phase === "intro"),
            body: (
                <p>
                    Now each road has a length. The route with the fewest roads is not always the
                    shortest: A → B is one road of length 4, but A → C → B is two roads of total
                    length 3.
                </p>
            ),
        },
        {
            title: "Best guesses",
            short: "Guesses",
            kind: "step",
            badge: "Setup",
            frame: at(frame => frame.phase === "start"),
            panel: "distance",
            body: (
                <p>
                    <strong>Dijkstra's algorithm</strong> keeps a best known distance for every
                    node. A is 0 away from itself. Every other node starts at ∞: no route known yet.
                </p>
            ),
        },
        {
            title: "Settle the nearest",
            short: "Settle A",
            kind: "step",
            frame: at(frame => isRelax(frame, "A", "C")),
            body: (
                <p>
                    Pick the unsettled node with the smallest guess, A, and call it final. Then try
                    each road out of it: B can be reached for 4 and C for 1.
                </p>
            ),
        },
        {
            title: "A better way round",
            short: "Improve B",
            kind: "step",
            frame: at(frame => isRelax(frame, "C", "B") && frame.isImproved),
            panel: "distance",
            body: (
                <p>
                    C is now the nearest, at 1, so it is settled next. Going through C reaches B for
                    1 + 2 = 3, better than 4. B's guess drops to 3.
                </p>
            ),
            note: {
                label: "WHY SETTLE THE NEAREST",
                text: "Every other route must first reach a node at least as far away, so with no negative roads nothing can beat it later.",
                tone: "idea",
            },
        },
        {
            title: "Outwards by cost",
            short: "Outwards",
            kind: "step",
            frame: at(frame => isRelax(frame, "B", "D") && frame.isImproved),
            body: (
                <p>
                    B is settled at 3. Through B, D costs 3 + 3 = 6 instead of 8 through C. The
                    settled region grows outwards in order of distance, not hops.
                </p>
            ),
        },
        {
            title: "Every distance final",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "distance",
            body: (
                <p>
                    D settles at 6, then E at 7. Every node is final, and the orange roads form the
                    tree of shortest routes from A.
                </p>
            ),
            note: {
                label: "COST",
                text: "With a priority queue for the nearest node: O((V + E) log V).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
