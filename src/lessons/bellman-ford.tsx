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
import { GRAPH_NODE, nodeTop, spot } from "./graph-tools";

type Input = { places: Record<string, [number, number]>; links: Link[]; start: string };

type Phase = "intro" | "start" | "relax" | "pass-end" | "check" | "done";

type Frame = {
    phase: Phase;
    distance: Record<string, number>;
    via: Record<string, string>;
    /** Pass number, starting at 1. The check pass is number V. */
    pass: number;
    /** Index into the edge list of the edge being tried. */
    edgeIndex: number;
    isImproved: boolean;
    /** Distances lowered so far in this pass. */
    changes: number;
};

const show = (value: number) => (value === Infinity ? "∞" : String(value).replace("-", "−"));

function makeFrames({ places, links, start }: Input): Frame[] {
    const names = Object.keys(places).sort();
    const frames: Frame[] = [];
    const distance: Record<string, number> = {};
    const via: Record<string, string> = {};
    for (const name of names) distance[name] = name === start ? 0 : Infinity;
    let pass = 0;
    let changes = 0;
    const add = (phase: Phase, edgeIndex = -1, isImproved = false) =>
        frames.push({
            phase,
            distance: { ...distance },
            via: { ...via },
            pass,
            edgeIndex,
            isImproved,
            changes,
        });

    add("intro");
    add("start");
    // V - 1 passes, then one more that should change nothing
    for (pass = 1; pass <= names.length; pass += 1) {
        changes = 0;
        links.forEach((link, index) => {
            const weight = link.weight ?? 1;
            const isImproved = distance[link.from] + weight < distance[link.to];
            if (isImproved) {
                changes += 1;
                if (pass < names.length) {
                    distance[link.to] = distance[link.from] + weight;
                    via[link.to] = link.from;
                }
            }
            if (pass < names.length) add("relax", index, isImproved);
        });
        add(pass < names.length ? "pass-end" : "check");
    }
    pass = names.length;
    add("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const tried = frame.edgeIndex >= 0 ? input.links[frame.edgeIndex] : null;
    const nodes = Object.keys(input.places).map(name => {
        let tone: BlockTone = frame.distance[name] === Infinity ? "plain" : "tint";
        if (frame.phase === "intro") tone = "plain";
        if (frame.phase === "done") tone = "good";
        if (tried?.to === name) tone = frame.isImproved ? "hot" : "dark";
        return { id: name, at: spot(input.places[name]), label: name, tone };
    });
    const edges = input.links.map((link, index) => ({
        from: link.from,
        to: link.to,
        isDirected: true,
        label: show(link.weight ?? 1),
        isActive:
            index === frame.edgeIndex ||
            (frame.phase !== "intro" && frame.via[link.to] === link.from),
    }));
    let message = "";
    if (frame.phase === "relax" && tried) {
        message = `${tried.to}: no better`;
        if (frame.distance[tried.from] === Infinity) message = `${tried.from} is still ∞: skip`;
        if (frame.isImproved) message = `${tried.to} lowered to ${show(frame.distance[tried.to])}`;
    }
    if (frame.phase === "pass-end") message = `pass ${frame.pass}: ${frame.changes} lowered`;
    if (frame.phase === "check") message = "one more pass: nothing changes";
    const focus = tried?.to ?? input.start;

    return (
        <Stage label="Shortest paths when a road can be negative" caption="every edge, every pass">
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
                              isAccent={tried?.to === name}
                          />
                      );
                  })
                : null}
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

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const passes = Object.keys(input.places).length - 1;
    return (
        <SidePanel
            title={`Best known distance from ${input.start}`}
            badge={
                frame.pass > 0 ? `pass ${Math.min(frame.pass, passes)} of ${passes}` : "no passes"
            }
            isHighlighted={panel === "distance"}
        >
            {Object.keys(input.places)
                .sort()
                .map(name => (
                    <StatRow
                        key={name}
                        label={name}
                        hint={frame.via[name] ? `via ${frame.via[name]}` : ""}
                        value={frame.phase === "intro" ? "?" : show(frame.distance[name])}
                        isActive={input.links[frame.edgeIndex]?.to === name}
                        tickOn={frame.distance[name]}
                    />
                ))}
            <p className="muted">
                Edge order each pass:{" "}
                {input.links.map(link => `${link.from}→${link.to}`).join(", ")}
            </p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    intro: [],
    start: [1],
    relax: [3, 4, 5],
    "pass-end": [2],
    check: [6, 7],
    done: [8],
};

const DEFAULT_INPUT: Input = {
    places: { A: [0, 1], B: [1.4, 0], C: [1.4, 2], D: [2.8, 0.6] },
    links: [
        { from: "B", to: "D", weight: 2 },
        { from: "C", to: "B", weight: -3 },
        { from: "A", to: "B", weight: 4 },
        { from: "A", to: "C", weight: 5 },
    ],
    start: "A",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "bellman-ford");

export const bellmanFord: Lesson<Input, Frame> = {
    id: "bellman-ford",
    pseudocode: [
        "dist[start] = 0, every other dist = ∞",
        "repeat V - 1 times:",
        "    for each edge u → v with length w:",
        "        if dist[u] + w < dist[v]:",
        "            dist[v] = dist[u] + w",
        "for each edge u → v: if it still improves,",
        "    report a negative cycle",
        "return dist",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A road that pays you",
            short: "Problem",
            kind: "problem",
            frame: at(frame => frame.phase === "intro"),
            body: (
                <p>
                    The edge C → B has length −3, like a road that pays you to drive it. Dijkstra
                    would settle B at 4 before it ever looks at C, and miss the cheaper route A → C
                    → B of 5 − 3 = 2.
                </p>
            ),
        },
        {
            title: "Settle nothing",
            short: "Setup",
            kind: "step",
            badge: "Setup",
            frame: at(frame => frame.phase === "start"),
            panel: "distance",
            body: (
                <p>
                    <strong>Bellman–Ford</strong> never calls a distance final early. It starts with
                    A = 0 and the rest at ∞, then simply tries every edge, again and again.
                </p>
            ),
        },
        {
            title: "Pass one",
            short: "Pass 1",
            kind: "step",
            badge: "Pass",
            frame: at(frame => frame.phase === "pass-end" && frame.pass === 1),
            panel: "distance",
            body: (
                <p>
                    Try all four edges in a fixed order. B → D and C → B do nothing yet, because B
                    and C are still ∞. Then A → B gives 4 and A → C gives 5.
                </p>
            ),
        },
        {
            title: "Pass two",
            short: "Pass 2",
            kind: "step",
            badge: "Pass",
            frame: at(frame => frame.phase === "pass-end" && frame.pass === 2),
            body: (
                <p>
                    Same edges, same order. B → D gives D = 6. C → B gives 5 − 3 = 2, better than 4,
                    so B drops to 2.
                </p>
            ),
        },
        {
            title: "Pass three",
            short: "Pass 3",
            kind: "step",
            badge: "Pass",
            frame: at(frame => frame.phase === "pass-end" && frame.pass === 3),
            body: (
                <p>
                    B → D now offers 2 + 2 = 4, so D drops from 6 to 4. A shortest route uses at
                    most V − 1 = 3 edges, so three passes are always enough.
                </p>
            ),
        },
        {
            title: "Slow, but never fooled",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "distance",
            body: (
                <p>
                    One extra pass changes nothing, so the distances are final: B = 2, C = 5, D = 4.
                    If that pass could still lower something, a loop of negative total length would
                    exist and no shortest route would.
                </p>
            ),
            note: {
                label: "COST",
                text: "V − 1 passes over E edges: O(V · E), slower than Dijkstra but safe with negative edges.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
