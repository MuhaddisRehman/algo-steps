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
import { GridBoard } from "../components/iso/grid-board";
import { GRAPH_NODE, neighboursOf, nodeTop, spot } from "./graph-tools";

type Input = { places: Record<string, [number, number]>; links: Link[]; focus: string };

type View = "nodes" | "edges" | "neighbours" | "list" | "matrix" | "weighted";

type Frame = {
    view: View;
    names: string[];
    /** Neighbours of each node, the adjacency list. */
    list: Record<string, string[]>;
    /** 1 where row and column are joined, the adjacency matrix. */
    matrix: number[][];
};

const VIEWS: View[] = ["nodes", "edges", "neighbours", "list", "matrix", "weighted"];

function makeFrames({ places, links }: Input): Frame[] {
    const names = Object.keys(places).sort();
    const list: Record<string, string[]> = {};
    for (const name of names) list[name] = neighboursOf(links, name);
    const matrix = names.map(row => names.map(column => (list[row].includes(column) ? 1 : 0)));
    return VIEWS.map(view => ({ view, names, list, matrix }));
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { focus } = input;
    if (frame.view === "matrix") {
        const focusRow = frame.names.indexOf(focus);
        return (
            <Stage label="The graph as an adjacency matrix" caption="1 = joined, 0 = not">
                <GridBoard
                    rows={frame.names.length}
                    columns={frame.names.length}
                    columnLabels={frame.names}
                    rowLabels={frame.names}
                    cell={(row, column) => {
                        const isJoined = frame.matrix[row][column] === 1;
                        let tone: BlockTone = isJoined ? "tint" : "plain";
                        if (row === focusRow && isJoined) tone = "hot";
                        return isJoined
                            ? { label: "1", tone, h: 0.5 }
                            : { label: "0", tone: row === focusRow ? "dark" : tone };
                    }}
                />
                <Tag
                    at={[0, focusRow * 1.15 + 0.5, 0.2]}
                    text={`row ${focus}: its neighbours`}
                    offset={[-110, -40]}
                    isAccent
                />
            </Stage>
        );
    }

    const hasEdges = frame.view !== "nodes";
    const isFocused = frame.view === "neighbours" || frame.view === "list";
    const nodes = frame.names.map(name => {
        let tone: BlockTone = "plain";
        if (isFocused && name === focus) tone = "hot";
        if (isFocused && frame.list[focus].includes(name)) tone = "tint";
        return { id: name, at: spot(input.places[name]), label: name, tone };
    });
    const edges = hasEdges
        ? input.links.map(link => ({
              from: link.from,
              to: link.to,
              isActive: isFocused && (link.from === focus || link.to === focus),
              isDirected: frame.view === "weighted",
              label: frame.view === "weighted" ? String(link.weight) : undefined,
          }))
        : [];

    return (
        <Stage label="A small graph of six places" caption={`${frame.names.length} nodes`}>
            <NodeGraph nodes={nodes} edges={edges} />
            {frame.view === "list"
                ? frame.names.map(name => {
                      const [x, y] = spot(input.places[name]);
                      return (
                          <FloorText
                              key={name}
                              at={[x + GRAPH_NODE / 2, y + GRAPH_NODE + 0.45, 0]}
                              text={frame.list[name].join(" ")}
                              size={12}
                              isAccent={name === focus}
                          />
                      );
                  })
                : null}
            {frame.view === "neighbours" ? (
                <Tag
                    at={nodeTop(spot(input.places[focus]))}
                    text={`${focus} touches ${frame.list[focus].join(", ")}`}
                    offset={[80, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const cells = frame.names.length ** 2;
    const filled = frame.matrix.flat().filter(value => value === 1).length;
    return (
        <SidePanel
            title="How it is stored"
            badge={`${frame.names.length} nodes · ${input.links.length} edges`}
            isHighlighted={panel === "storage"}
        >
            {frame.view === "nodes" || frame.view === "edges" ? (
                <>
                    <StatRow label="Nodes" hint="the things" value={frame.names.length} />
                    <StatRow
                        label="Edges"
                        hint="the links"
                        value={frame.view === "edges" ? input.links.length : "–"}
                    />
                </>
            ) : null}
            {frame.view === "neighbours" ? (
                <CellRow
                    label={`Neighbours of ${input.focus}`}
                    cells={frame.list[input.focus].map(name => ({ label: name, state: "hot" }))}
                />
            ) : null}
            {frame.view === "list"
                ? frame.names.map(name => (
                      <StatRow
                          key={name}
                          label={name}
                          value={frame.list[name].join(", ")}
                          isActive={name === input.focus}
                      />
                  ))
                : null}
            {frame.view === "matrix" ? (
                <>
                    <StatRow label="Cells" hint="n × n" value={cells} />
                    <StatRow label="Cells that say 1" value={filled} isActive />
                    <p className="muted">Each edge shows up twice: row A column B, and B, A.</p>
                </>
            ) : null}
            {frame.view === "weighted"
                ? input.links.map(link => (
                      <StatRow
                          key={`${link.from}${link.to}`}
                          label={`${link.from} → ${link.to}`}
                          value={link.weight ?? 1}
                      />
                  ))
                : null}
        </SidePanel>
    );
}

const DEFAULT_INPUT: Input = {
    places: { A: [0, 1], B: [1, 0], C: [1, 2], D: [2, 1], E: [2, 3], F: [3, 0] },
    links: [
        { from: "A", to: "B", weight: 4 },
        { from: "A", to: "C", weight: 2 },
        { from: "B", to: "D", weight: 5 },
        { from: "C", to: "D", weight: 3 },
        { from: "C", to: "E", weight: 6 },
        { from: "D", to: "F", weight: 1 },
    ],
    focus: "C",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "graph-representation");

export const graphRepresentation: Lesson<Input, Frame> = {
    id: "graph-representation",
    pseudocode: [
        "# adjacency list: one list per node",
        "neighbours = { A: [B, C], B: [A, D], ... }",
        "for next in neighbours[node]: ...",
        "# adjacency matrix: one row per node",
        "joined[row][column] = 1 if an edge, else 0",
        "if joined[a][b] == 1: ...",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Things…",
            short: "Nodes",
            kind: "concept",
            frame: at(frame => frame.view === "nodes"),
            panel: "storage",
            body: (
                <p>
                    A graph starts with a set of things: places, people, web pages, tasks. Each one
                    is a <strong>node</strong> (also called a vertex).
                </p>
            ),
        },
        {
            title: "…and the links between them",
            short: "Edges",
            kind: "concept",
            frame: at(frame => frame.view === "edges"),
            body: (
                <p>
                    An <strong>edge</strong> joins two nodes: a road, a friendship, a hyperlink.
                    Here six edges join six nodes. Nothing says where the nodes sit; only the links
                    matter.
                </p>
            ),
        },
        {
            title: "Neighbours",
            short: "Neighbours",
            kind: "concept",
            frame: at(frame => frame.view === "neighbours"),
            panel: "storage",
            body: (
                <p>
                    Two nodes joined by an edge are <strong>neighbours</strong>. C has three: A, D
                    and E. Almost every graph algorithm asks the same question again and again: who
                    are this node's neighbours?
                </p>
            ),
        },
        {
            title: "An adjacency list",
            short: "List",
            kind: "concept",
            badge: "Storage",
            frame: at(frame => frame.view === "list"),
            panel: "storage",
            body: (
                <p>
                    Store, for each node, a list of its neighbours. Answering "who are C's
                    neighbours?" means reading one short list.
                </p>
            ),
            note: {
                label: "COST",
                text: "Space O(V + E). Checking one particular edge means scanning a list.",
                tone: "scale",
            },
        },
        {
            title: "An adjacency matrix",
            short: "Matrix",
            kind: "concept",
            badge: "Storage",
            frame: at(frame => frame.view === "matrix"),
            panel: "storage",
            body: (
                <p>
                    Or keep a grid with a row and a column per node, and a 1 where two nodes are
                    joined. Row C has a 1 under A, D and E.
                </p>
            ),
            note: {
                label: "COST",
                text: "Checking one edge is O(1), but the grid takes O(V²) space even when edges are few.",
                tone: "scale",
            },
        },
        {
            title: "Direction and weight",
            short: "Variations",
            kind: "concept",
            badge: "Variations",
            frame: at(frame => frame.view === "weighted"),
            panel: "storage",
            body: (
                <p>
                    Edges can be one-way, drawn as arrows, like a one-way street. They can also
                    carry a <strong>weight</strong>, such as a distance or a price. Both fit in
                    either store: keep the weight next to the neighbour or in the matrix cell.
                </p>
            ),
        },
    ],
    activeLines: frame =>
        ({
            nodes: [],
            edges: [],
            neighbours: [3],
            list: [1, 2, 3],
            matrix: [4, 5, 6],
            weighted: [2, 5],
        })[frame.view],
    Scene,
    Side,
};
