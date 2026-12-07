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

type Phase = "start" | "new-piece" | "spread" | "piece-done" | "done";

type Frame = {
    phase: Phase;
    /** Piece number of each labelled node, starting at 1. */
    piece: Record<string, number>;
    pieces: number;
    current: string | null;
    edge: [string, string] | null;
};

/** Block tone for each piece number, cycling if there are more pieces than tones. */
const PIECE_TONES: BlockTone[] = ["good", "tint", "dark"];

function makeFrames({ places, links }: Input): Frame[] {
    const frames: Frame[] = [];
    const piece: Record<string, number> = {};
    let pieces = 0;
    const add = (phase: Phase, current: string | null, edge: [string, string] | null = null) =>
        frames.push({ phase, piece: { ...piece }, pieces, current, edge });

    add("start", null);
    for (const node of Object.keys(places).sort()) {
        if (node in piece) continue;
        pieces += 1;
        piece[node] = pieces;
        add("new-piece", node);
        const stack = [node];
        while (stack.length > 0) {
            const from = stack.pop() as string;
            for (const next of neighboursOf(links, from)) {
                if (next in piece) continue;
                piece[next] = pieces;
                stack.push(next);
                add("spread", next, [from, next]);
            }
        }
        add("piece-done", node);
    }
    add("done", null);
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const nodes = Object.keys(input.places).map(name => {
        const number = frame.piece[name];
        let tone: BlockTone = number ? PIECE_TONES[(number - 1) % PIECE_TONES.length] : "plain";
        if (name === frame.current && frame.phase !== "piece-done") tone = "hot";
        return { id: name, at: spot(input.places[name]), label: name, tone };
    });
    const edges = input.links.map(link => ({
        from: link.from,
        to: link.to,
        isActive:
            frame.piece[link.from] !== undefined && frame.piece[link.from] === frame.piece[link.to],
    }));
    let message = "";
    if (frame.phase === "new-piece")
        message = `${frame.current} has no label: piece ${frame.pieces}`;
    if (frame.phase === "spread" && frame.edge)
        message = `reach ${frame.edge[1]} from ${frame.edge[0]}`;
    if (frame.phase === "piece-done") message = `nothing new: piece ${frame.pieces} done`;

    return (
        <Stage label="A graph in several pieces" caption="one colour per piece">
            <NodeGraph nodes={nodes} edges={edges} />
            {Object.keys(input.places)
                .filter(name => frame.piece[name])
                .map(name => {
                    const [x, y] = spot(input.places[name]);
                    return (
                        <FloorText
                            key={name}
                            at={[x + GRAPH_NODE / 2, y + GRAPH_NODE + 0.45, 0]}
                            text={`piece ${frame.piece[name]}`}
                            size={12}
                            isAccent={name === frame.current}
                        />
                    );
                })}
            {message && frame.current ? (
                <Tag
                    at={nodeTop(spot(input.places[frame.current]))}
                    text={message}
                    offset={[70, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const groups = Array.from({ length: frame.pieces }, (_, index) =>
        Object.keys(input.places)
            .sort()
            .filter(name => frame.piece[name] === index + 1)
    );
    const unlabelled = Object.keys(input.places).filter(name => !frame.piece[name]);
    return (
        <SidePanel
            title="The pieces"
            badge={countLabel(frame.pieces, "piece")}
            isHighlighted={panel === "pieces"}
        >
            {groups.map((members, index) => (
                <StatRow
                    key={index}
                    label={`Piece ${index + 1}`}
                    value={members.join(" ")}
                    isActive={index + 1 === frame.pieces && frame.phase !== "done"}
                />
            ))}
            <StatRow label="Not labelled yet" value={unlabelled.join(" ") || "–"} />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    "new-piece": [2, 3, 4],
    spread: [5],
    "piece-done": [2],
    done: [6],
};

const DEFAULT_INPUT: Input = {
    places: { A: [0, 0], B: [1, 0], C: [0.5, 1], D: [2.2, 0], E: [2.2, 1], F: [3.3, 0.5] },
    links: [
        { from: "A", to: "B" },
        { from: "B", to: "C" },
        { from: "A", to: "C" },
        { from: "D", to: "E" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "connected-components");

export const connectedComponents: Lesson<Input, Frame> = {
    id: "connected-components",
    pseudocode: [
        "pieces = 0",
        "for node in graph:",
        "    if node has no label:",
        "        pieces = pieces + 1",
        "        label everything reachable with pieces",
        "return pieces",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "How many pieces?",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Some nodes cannot reach others at all. The graph falls apart into separate{" "}
                    <strong>pieces</strong>, or connected components. How many are there, and who is
                    in each?
                </p>
            ),
        },
        {
            title: "Spread from any node",
            short: "Spread",
            kind: "step",
            frame: at(frame => frame.phase === "piece-done" && frame.pieces === 1),
            panel: "pieces",
            body: (
                <p>
                    Start at A, give it label 1, and spread along every edge with a BFS or DFS.
                    Everything it reaches, B and C, gets the same label. When the spreading stops,
                    the piece is complete.
                </p>
            ),
        },
        {
            title: "Find the next unlabelled one",
            short: "Next piece",
            kind: "step",
            frame: at(frame => frame.phase === "new-piece" && frame.pieces === 2),
            body: (
                <p>
                    Walk down the list of nodes. B and C already have labels, so skip them. D has
                    none: it must belong to a new piece. Label it 2 and spread again.
                </p>
            ),
        },
        {
            title: "A piece of one",
            short: "Alone",
            kind: "step",
            frame: at(frame => frame.phase === "piece-done" && frame.pieces === 3),
            body: (
                <p>
                    F has no edges at all. Spreading from it reaches nothing else, but it still
                    counts: a piece of one node, label 3.
                </p>
            ),
        },
        {
            title: "The paint bucket",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "pieces",
            body: (
                <p>
                    Three pieces. It works like the paint bucket in a drawing app: pour colour on
                    one spot and it fills everything connected, then move to an unpainted spot.
                </p>
            ),
            note: {
                label: "COST",
                text: "Every node is labelled once and every edge crossed once or twice: O(V + E).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
