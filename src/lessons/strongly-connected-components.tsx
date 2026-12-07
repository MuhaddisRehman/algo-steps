import type { Link } from "./graph-tools";
import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";
import { GRAPH_NODE, neighboursOf, nodeTop, spot } from "./graph-tools";

type Input = { places: Record<string, [number, number]>; links: Link[] };

type Phase = "start" | "loop" | "one-way" | "enter" | "finish" | "claim" | "group-done" | "done";

type Frame = {
    phase: Phase;
    /** Finishing number of each node from pass one, counting up from 1. */
    finished: Record<string, number>;
    /** Group of each node from pass two, counting up from 1. */
    group: Record<string, number>;
    groups: number;
    current: string | null;
    /** Arrows are drawn reversed during pass two. */
    isReversed: boolean;
    /** Nodes and arrows to point out, for the explanation frames. */
    marked: string[];
    markedLinks: string[];
};

type RunState = Pick<Frame, "finished" | "group" | "groups" | "current" | "isReversed">;

const GROUP_TONES: BlockTone[] = ["good", "tint", "dark"];

const linkKey = (from: string, to: string) => `${from}>${to}`;

/** Kosaraju's two passes. Calls `record` after every move with the state so far. */
function kosaraju(
    names: string[],
    links: Link[],
    record: (phase: Phase, state: RunState) => void
): Record<string, number> {
    const state: RunState = {
        finished: {},
        group: {},
        groups: 0,
        current: null,
        isReversed: false,
    };
    const seen = new Set<string>();
    let count = 0;
    const firstPass = (node: string) => {
        seen.add(node);
        state.current = node;
        record("enter", state);
        for (const next of neighboursOf(links, node, true)) if (!seen.has(next)) firstPass(next);
        count += 1;
        state.finished[node] = count;
        state.current = node;
        record("finish", state);
    };
    for (const name of names) if (!seen.has(name)) firstPass(name);

    state.isReversed = true;
    const reversed = links.map(link => ({ from: link.to, to: link.from }));
    const claim = (node: string) => {
        state.group[node] = state.groups;
        state.current = node;
        record("claim", state);
        for (const next of neighboursOf(reversed, node, true))
            if (state.group[next] === undefined) claim(next);
    };
    const byFinish = [...names].sort((a, b) => state.finished[b] - state.finished[a]);
    for (const name of byFinish) {
        if (state.group[name] !== undefined) continue;
        state.groups += 1;
        claim(name);
        state.current = null;
        record("group-done", state);
    }
    return state.group;
}

function makeFrames({ places, links }: Input): Frame[] {
    const names = Object.keys(places).sort();
    const frames: Frame[] = [];
    const empty: RunState = {
        finished: {},
        group: {},
        groups: 0,
        current: null,
        isReversed: false,
    };
    const add = (
        phase: Phase,
        state: RunState,
        marked: string[] = [],
        markedLinks: string[] = []
    ) =>
        frames.push({
            phase,
            finished: { ...state.finished },
            group: { ...state.group },
            groups: state.groups,
            current: state.current,
            isReversed: state.isReversed,
            marked,
            markedLinks,
        });

    // the explanation frames point at the answer, so work it out quietly first
    const answer = kosaraju(names, links, () => {});
    const first = names.filter(name => answer[name] === answer[names[0]]);
    const inside = links.filter(link => first.includes(link.from) && first.includes(link.to));
    const leaving = links.filter(link => first.includes(link.from) && !first.includes(link.to));
    add("start", empty);
    add(
        "loop",
        empty,
        first,
        inside.map(link => linkKey(link.from, link.to))
    );
    add(
        "one-way",
        empty,
        leaving.map(link => link.to),
        leaving.map(link => linkKey(link.from, link.to))
    );
    kosaraju(names, links, (phase, state) => add(phase, state));
    const last = frames[frames.length - 1];
    frames.push({ ...last, phase: "done", isReversed: false });
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const nodes = Object.keys(input.places).map(name => {
        const group = frame.group[name];
        let tone: BlockTone = "plain";
        if (group) tone = GROUP_TONES[(group - 1) % GROUP_TONES.length];
        if (frame.marked.includes(name)) tone = "tint";
        if (name === frame.current) tone = "hot";
        return { id: name, at: spot(input.places[name]), label: name, tone };
    });
    const edges = input.links.map(link => {
        const isInside =
            frame.group[link.from] !== undefined && frame.group[link.from] === frame.group[link.to];
        return {
            from: frame.isReversed ? link.to : link.from,
            to: frame.isReversed ? link.from : link.to,
            isDirected: true,
            isActive: frame.markedLinks.includes(linkKey(link.from, link.to)) || isInside,
        };
    });
    let message = "";
    if (frame.phase === "loop") message = "each can reach the others";
    if (frame.phase === "one-way") message = "no arrow leads back";
    if (frame.phase === "enter") message = `go to ${frame.current}`;
    if (frame.phase === "finish" && frame.current)
        message = `${frame.current} finishes #${frame.finished[frame.current]}`;
    if (frame.phase === "claim") message = `${frame.current} joins group ${frame.groups}`;
    const focus = frame.current ?? frame.marked[0];

    return (
        <Stage
            label="Groups of nodes that can all reach each other"
            caption={frame.isReversed ? "arrows reversed" : "one-way arrows"}
        >
            <NodeGraph nodes={nodes} edges={edges} />
            {Object.keys(frame.finished).map(name => {
                const [x, y] = spot(input.places[name]);
                return (
                    <FloorText
                        key={name}
                        at={[x + GRAPH_NODE / 2, y + GRAPH_NODE + 0.45, 0]}
                        text={`#${frame.finished[name]}`}
                        size={12}
                        isAccent={name === frame.current}
                    />
                );
            })}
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
    const names = Object.keys(input.places).sort();
    const byFinish = names
        .filter(name => frame.finished[name])
        .sort((a, b) => frame.finished[b] - frame.finished[a]);
    return (
        <SidePanel
            title="The search"
            badge={countLabel(frame.groups, "group")}
            isHighlighted={panel === "search"}
        >
            <StatRow
                label="Pass one"
                hint="latest finish first"
                value={byFinish.join(" ") || "–"}
                isActive={!frame.isReversed && frame.phase !== "done"}
            />
            {Array.from({ length: frame.groups }, (_, index) => (
                <StatRow
                    key={index}
                    label={`Group ${index + 1}`}
                    value={names.filter(name => frame.group[name] === index + 1).join(" ")}
                    isActive={frame.isReversed && index + 1 === frame.groups}
                />
            ))}
            <p className="muted">
                Pass two starts from the latest finisher and follows reversed arrows.
            </p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    loop: [],
    "one-way": [],
    enter: [1],
    finish: [1, 2],
    claim: [5, 6],
    "group-done": [4],
    done: [3, 4, 5, 6],
};

const DEFAULT_INPUT: Input = {
    places: { A: [0, 0], B: [1.2, 0], C: [0.6, 1.3], D: [2, 2.2], E: [3.4, 2.2], F: [3.4, 0.8] },
    links: [
        { from: "A", to: "B" },
        { from: "B", to: "C" },
        { from: "C", to: "A" },
        { from: "C", to: "D" },
        { from: "D", to: "E" },
        { from: "E", to: "D" },
        { from: "E", to: "F" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "strongly-connected-components");

export const stronglyConnectedComponents: Lesson<Input, Frame> = {
    id: "strongly-connected-components",
    pseudocode: [
        "pass one: dfs over every node,",
        "    numbering each node as it finishes",
        "pass two: reverse every arrow",
        "    for node from the highest number down:",
        "        if unclaimed: dfs from it and claim",
        "        everything reached as one group",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "There, but not back",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Following the arrows, A can reach F, but nothing leads from F back to A. Which
                    nodes can reach each other <em>both ways</em>? Such a group is a{" "}
                    <strong>strongly connected component</strong>.
                </p>
            ),
        },
        {
            title: "A loop holds a group together",
            short: "Loops",
            kind: "concept",
            frame: at(frame => frame.phase === "loop"),
            body: (
                <p>
                    A → B → C → A is a loop, so each of the three can reach the other two. Nodes
                    that share a loop always belong to the same group.
                </p>
            ),
        },
        {
            title: "A one-way road divides",
            short: "One-way",
            kind: "concept",
            frame: at(frame => frame.phase === "one-way"),
            body: (
                <p>
                    C → D leaves the loop, and no path comes back. So D is in a different group from
                    C, even though C can reach it.
                </p>
            ),
        },
        {
            title: "Pass one: go as deep as you can",
            short: "Pass one",
            kind: "step",
            frame: at(frame => frame.phase === "enter" && frame.current === "F"),
            panel: "search",
            body: (
                <p>
                    Run a depth-first search from A along the arrows: B, C, D, E and finally F, the
                    deepest point. Nothing is decided yet.
                </p>
            ),
        },
        {
            title: "Number them on the way out",
            short: "Numbers",
            kind: "step",
            frame: at(frame => frame.phase === "finish" && frame.current === "A"),
            panel: "search",
            body: (
                <p>
                    Each node gets a number when the search leaves it for good. F finishes first, A
                    last. The node with the highest number sits in a group with no arrows coming in
                    from other groups.
                </p>
            ),
        },
        {
            title: "Pass two: walk the arrows backwards",
            short: "Pass two",
            kind: "step",
            frame: at(frame => frame.phase === "group-done" && frame.groups === 1),
            body: (
                <p>
                    Reverse every arrow and search again, starting from the highest number, A.
                    Reversed, the arrow out of the loop points in, so the search is trapped inside
                    A, B and C: exactly one group.
                </p>
            ),
        },
        {
            title: "A map of the groups",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "search",
            body: (
                <p>
                    Continuing with the next highest unclaimed node gives D and E, then F alone.
                    Three groups. Shrinking each to a dot leaves a graph with no loops.
                </p>
            ),
            note: {
                label: "COST",
                text: "Two depth-first searches and one reversal: O(V + E).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
