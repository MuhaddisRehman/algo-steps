import type { Lesson, SimulationProps } from "./types";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorEdge } from "../components/iso/floor-edge";
import { FloorText } from "../components/iso/floor-text";

type Input = { start: string };

type Phase = "start" | "visit" | "discover" | "done";

type Frame = {
    queue: string[];
    distance: Record<string, number>;
    parent: Record<string, string>;
    visited: string[];
    current: string | null;
    edge: [string, string] | null;
    phase: Phase;
};

const SPACING = 2.7;
const NODE_SIZE = 1.2;

const POSITIONS: Record<string, [number, number]> = {
    A: [0, 1],
    B: [1, 0],
    C: [1, 2],
    D: [2, 0],
    E: [2, 1],
    F: [2, 2],
    G: [3, 1],
};

const EDGES: [string, string][] = [
    ["A", "B"],
    ["A", "C"],
    ["B", "D"],
    ["B", "E"],
    ["C", "E"],
    ["C", "F"],
    ["D", "G"],
    ["E", "G"],
    ["F", "G"],
];

const NODES = Object.keys(POSITIONS);

function neighbours(node: string): string[] {
    return EDGES.flatMap(([from, to]) => {
        if (from === node) return [to];
        if (to === node) return [from];
        return [];
    }).sort();
}

function makeFrames({ start }: Input): Frame[] {
    const queue = [start];
    const distance: Record<string, number> = { [start]: 0 };
    const parent: Record<string, string> = {};
    const visited: string[] = [];
    const frames: Frame[] = [];
    const push = (phase: Phase, current: string | null, edge: [string, string] | null) =>
        frames.push({
            queue: [...queue],
            distance: { ...distance },
            parent: { ...parent },
            visited: [...visited],
            current,
            edge,
            phase,
        });

    push("start", null, null);
    while (queue.length > 0) {
        const node = queue.shift() as string;
        visited.push(node);
        push("visit", node, null);
        for (const next of neighbours(node)) {
            if (next in distance) continue;
            distance[next] = distance[node] + 1;
            parent[next] = node;
            queue.push(next);
            push("discover", node, [node, next]);
        }
    }
    push("done", null, null);
    return frames;
}

function centre(node: string): [number, number, number] {
    const [gridX, gridY] = POSITIONS[node];
    return [gridX * SPACING + NODE_SIZE / 2, gridY * SPACING + NODE_SIZE / 2, 0];
}

function isSameEdge(edge: [string, string] | null, from: string, to: string): boolean {
    if (!edge) return false;
    return (edge[0] === from && edge[1] === to) || (edge[0] === to && edge[1] === from);
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const drawOrder = [...NODES].sort((left, right) => {
        const [leftX, leftY] = POSITIONS[left];
        const [rightX, rightY] = POSITIONS[right];
        return leftX + leftY - (rightX + rightY);
    });

    return (
        <Stage label="Breadth-first search on a graph">
            {EDGES.map(([from, to]) => {
                const isTree = frame.parent[to] === from || frame.parent[from] === to;
                return (
                    <FloorEdge
                        key={`${from}${to}`}
                        from={centre(from)}
                        to={centre(to)}
                        isActive={isSameEdge(frame.edge, from, to) || isTree}
                    />
                );
            })}
            {drawOrder.map(node => {
                const [gridX, gridY] = POSITIONS[node];
                const isCurrent = frame.current === node;
                const isVisited = frame.visited.includes(node);
                const isQueued = frame.queue.includes(node);
                const isNew = frame.edge?.[1] === node;
                let tone: "plain" | "hot" | "good" | "dark" = "dark";
                if (isQueued) tone = "plain";
                if (isVisited) tone = "good";
                if (isCurrent || isNew) tone = "hot";
                return (
                    <Block
                        key={node}
                        x={gridX * SPACING}
                        y={gridY * SPACING}
                        z={isCurrent ? 0.5 : 0}
                        w={NODE_SIZE}
                        d={NODE_SIZE}
                        h={0.7}
                        label={node}
                        labelSize={22}
                        tone={tone}
                    />
                );
            })}
            {NODES.filter(node => node in frame.distance).map(node => {
                const [gridX, gridY] = POSITIONS[node];
                return (
                    <FloorText
                        key={node}
                        at={[
                            gridX * SPACING + NODE_SIZE / 2,
                            gridY * SPACING + NODE_SIZE + 0.55,
                            0,
                        ]}
                        text={`d = ${frame.distance[node]}`}
                        size={12}
                        isAccent={frame.edge?.[1] === node}
                    />
                );
            })}
            {frame.current ? (
                <Tag
                    at={[
                        POSITIONS[frame.current][0] * SPACING + NODE_SIZE,
                        POSITIONS[frame.current][1] * SPACING + NODE_SIZE / 2,
                        0.85,
                    ]}
                    text={frame.edge ? `found ${frame.edge[1]}` : `visit ${frame.current}`}
                    offset={[56, -56]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="Waiting their turn"
                badge={`${frame.queue.length} queued`}
                isHighlighted={panel === "queue"}
            >
                <CellRow
                    cells={frame.queue.map((node, index) => ({
                        key: node,
                        label: node,
                        state:
                            index === frame.queue.length - 1 && frame.phase === "discover"
                                ? "hot"
                                : "live",
                    }))}
                    emptyLabel="empty"
                />
                <p className="muted" style={{ marginTop: 8 }}>
                    Front → back. Visited so far: {frame.visited.join(" → ") || "none"}
                </p>
            </SidePanel>
            <SidePanel title="Hops from A" isHighlighted={panel === "distance"}>
                {NODES.map(node => (
                    <StatRow
                        key={node}
                        label={node}
                        hint={frame.parent[node] ? `via ${frame.parent[node]}` : ""}
                        value={node in frame.distance ? frame.distance[node] : "–"}
                        isActive={frame.edge?.[1] === node}
                    />
                ))}
            </SidePanel>
        </>
    );
}

const DEFAULT_INPUT: Input = { start: "A" };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "breadth-first-search");

export const breadthFirstSearch: Lesson<Input, Frame> = {
    id: "breadth-first-search",
    pseudocode: [
        "bfs(graph, start):",
        "    queue = [start]; dist[start] = 0",
        "    while queue is not empty:",
        "        node = queue.pop_front()",
        "        for next in neighbours(node):",
        "            if next not in dist:",
        "                dist[next] = dist[node] + 1",
        "                queue.push_back(next)",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Nearest first",
            short: "Start",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Seven places joined by roads. From <strong>A</strong>, how many hops does it
                    take to reach each one? BFS spreads out like a ripple: everything 1 hop away
                    first, then 2 hops, and so on.
                </p>
            ),
        },
        {
            title: "The first ring",
            panel: "queue",
            short: "Ring 1",
            kind: "step",
            frame: at(frame => frame.edge?.[1] === "C"),
            body: (
                <p>
                    Take A from the queue and look along its roads. B and C are new, so they get
                    distance 1 and join the <strong>back</strong> of the queue. They are marked as
                    seen the moment they are queued.
                </p>
            ),
        },
        {
            title: "The queue keeps the order",
            short: "FIFO",
            kind: "step",
            frame: at(frame => frame.edge?.[1] === "E"),
            body: (
                <p>
                    B leaves the queue next, because it came in first. Its new neighbours D and E
                    get distance 2 and wait behind C, so the whole first ring is finished before the
                    second starts.
                </p>
            ),
        },
        {
            title: "Seen means skip",
            short: "Skip",
            kind: "step",
            frame: at(frame => frame.phase === "visit" && frame.current === "E"),
            panel: "distance",
            body: (
                <p>
                    E's roads lead to B, C and G. All three already have a distance, so E adds
                    nothing. Without this check, nodes would be queued again and again.
                </p>
            ),
        },
        {
            title: "Fewest edges",
            panel: "distance",
            short: "Done",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    The queue is empty. Each distance is the fewest roads from A, and the orange
                    edges form the shortest-path tree. For weighted roads, use Dijkstra's algorithm
                    instead.
                </p>
            ),
            note: {
                label: "COST",
                text: "Every node is queued once and every edge looked at once or twice: O(V + E).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame =>
        ({ start: [1, 2], visit: [3, 4], discover: [5, 6, 7, 8], done: [3] })[frame.phase],
    Scene,
    Side,
};
