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
import { FloorText } from "../components/iso/floor-text";
import { GRAPH_NODE, findLink, neighboursOf, nodeTop, spot } from "./graph-tools";

type Input = { places: Record<string, [number, number]>; links: Link[]; start: string };

type Phase = "start" | "offer" | "add" | "done";

type Offer = { weight: number; via: string };

type Frame = {
    phase: Phase;
    tree: string[];
    /** Cheapest known edge from the tree to each node outside it. */
    offers: Record<string, Offer>;
    /** Tree edges as [inside node, node it brought in]. */
    edges: [string, string][];
    node: string | null;
    isImproved: boolean;
    /** The offer this one replaced, if any. */
    previous: number | null;
    total: number;
};

function makeFrames({ places, links, start }: Input): Frame[] {
    const names = Object.keys(places).sort();
    const tree = [start];
    const offers: Record<string, Offer> = {};
    const edges: [string, string][] = [];
    const frames: Frame[] = [];
    let total = 0;
    const add = (
        phase: Phase,
        node: string | null = null,
        isImproved = false,
        previous: number | null = null
    ) =>
        frames.push({
            phase,
            tree: [...tree],
            offers: { ...offers },
            edges: [...edges],
            node,
            isImproved,
            previous,
            total,
        });
    const collectOffers = (from: string) => {
        for (const next of neighboursOf(links, from)) {
            if (tree.includes(next)) continue;
            const weight = findLink(links, from, next)?.weight ?? 1;
            const previous = offers[next]?.weight ?? null;
            if (previous !== null && previous <= weight) continue;
            offers[next] = { weight, via: from };
            add("offer", next, previous !== null, previous);
        }
    };

    add("start", start);
    collectOffers(start);
    while (tree.length < names.length) {
        const outside = Object.keys(offers);
        if (outside.length === 0) break;
        const node = outside.reduce((best, name) =>
            offers[name].weight < offers[best].weight ? name : best
        );
        const { weight, via } = offers[node];
        delete offers[node];
        tree.push(node);
        edges.push([via, node]);
        total += weight;
        add("add", node);
        collectOffers(node);
    }
    add("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const nodes = Object.keys(input.places).map(name => {
        let tone: BlockTone = "plain";
        if (frame.offers[name]) tone = "tint";
        if (frame.tree.includes(name)) tone = "good";
        if (name === frame.node && frame.phase !== "done") tone = "hot";
        return { id: name, at: spot(input.places[name]), label: name, tone };
    });
    const isTreeEdge = (link: Link) =>
        frame.edges.some(
            ([from, to]) =>
                (from === link.from && to === link.to) || (from === link.to && to === link.from)
        );
    const isOfferEdge = (link: Link) =>
        Object.entries(frame.offers).some(
            ([name, offer]) =>
                (link.from === name && link.to === offer.via) ||
                (link.to === name && link.from === offer.via)
        );
    const edges = input.links.map(link => ({
        from: link.from,
        to: link.to,
        label: String(link.weight),
        isActive: isTreeEdge(link),
        isFaded:
            frame.phase === "done" ? !isTreeEdge(link) : !isTreeEdge(link) && !isOfferEdge(link),
    }));
    let message = "";
    if (frame.phase === "start") message = `the tree starts as ${input.start}`;
    if (frame.phase === "offer" && frame.node) {
        const offer = frame.offers[frame.node];
        message = frame.isImproved
            ? `${frame.node}: ${frame.previous} → ${offer.weight} via ${offer.via}`
            : `${frame.node}: ${offer.weight} via ${offer.via}`;
    }
    if (frame.phase === "add") message = `bring in ${frame.node}`;
    if (frame.phase === "done") message = `total ${frame.total}`;
    const focus = frame.node ?? input.start;

    return (
        <Stage label="Growing one cheap tree from a start node" caption="Prim's algorithm">
            <NodeGraph nodes={nodes} edges={edges} />
            {Object.entries(frame.offers).map(([name, offer]) => {
                const [x, y] = spot(input.places[name]);
                return (
                    <FloorText
                        key={name}
                        at={[x + GRAPH_NODE / 2, y + GRAPH_NODE + 0.45, 0]}
                        text={`offer ${offer.weight}`}
                        size={12}
                        isAccent={name === frame.node}
                    />
                );
            })}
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

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="The tree"
            badge={`${frame.tree.length} in`}
            isHighlighted={panel === "tree"}
        >
            <CellRow
                label="In the tree"
                cells={frame.tree.map(name => ({
                    key: name,
                    label: name,
                    state: name === frame.node ? "hot" : "good",
                }))}
            />
            {Object.entries(frame.offers)
                .sort((a, b) => a[1].weight - b[1].weight)
                .map(([name, offer]) => (
                    <StatRow
                        key={name}
                        label={`Offer for ${name}`}
                        hint={`via ${offer.via}`}
                        value={offer.weight}
                        isActive={name === frame.node}
                    />
                ))}
            <StatRow label="Total cost" value={frame.total} tickOn={frame.total} isActive />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    offer: [5, 6],
    add: [2, 3, 4],
    done: [7],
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
    start: "A",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "prims-algorithm");

export const primsAlgorithm: Lesson<Input, Frame> = {
    id: "prims-algorithm",
    pseudocode: [
        "tree = {start}",
        "while some node is outside the tree:",
        "    take the cheapest edge leaving the tree",
        "    add the node at its far end",
        "    for edges from that node to outside nodes:",
        "        keep it if it beats the node's best offer",
        "return the tree",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Grow one tree",
            short: "Idea",
            kind: "concept",
            frame: 0,
            body: (
                <p>
                    Same towns, same cable prices, same goal as Kruskal. But <strong>Prim</strong>{" "}
                    grows a single tree outwards from a start town, A, instead of joining scattered
                    pieces.
                </p>
            ),
        },
        {
            title: "The cheapest edge leaving the tree",
            short: "Add B",
            kind: "step",
            frame: at(frame => frame.phase === "add" && frame.node === "B"),
            panel: "tree",
            body: (
                <p>
                    Edges out of the tree offer to bring in B for 1 or C for 3. Take the cheapest: B
                    joins the tree.
                </p>
            ),
        },
        {
            title: "Again, from the whole tree",
            short: "Add C",
            kind: "step",
            frame: at(frame => frame.phase === "add" && frame.node === "C"),
            body: (
                <p>
                    Now every edge leaving A <em>or</em> B counts. B offers C for 2, cheaper than
                    A's 3, and that beats E's offer of 7. C joins for 2.
                </p>
            ),
        },
        {
            title: "A better offer turns up",
            short: "Better offer",
            kind: "step",
            frame: at(frame => frame.phase === "offer" && frame.node === "E" && frame.isImproved),
            panel: "tree",
            body: (
                <p>
                    C brings in D for 4. D is next to E with a cable of 1, so E's best offer drops
                    from 7 to 1. Each outside node only remembers its cheapest way in.
                </p>
            ),
        },
        {
            title: "Everyone is in",
            short: "Add E",
            kind: "step",
            frame: at(frame => frame.phase === "add" && frame.node === "E"),
            body: (
                <p>
                    E joins for 1. All five towns are in one tree with four edges, and the costly
                    B–E cable was never used.
                </p>
            ),
        },
        {
            title: "Dijkstra’s cousin",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "tree",
            body: (
                <p>
                    Total cost 8, the same as Kruskal found. The loop looks like Dijkstra's, with
                    one change: a node's offer is the single edge into the tree, not the whole
                    distance from the start.
                </p>
            ),
            note: {
                label: "COST",
                text: "With a heap of offers: O(E log V).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
