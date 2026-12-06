import type { Lesson, LabProps, SimulationProps } from "./types";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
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
    const view = viewFor(
        [{ x: 0, y: 0, z: 0, w: 3 * SPACING + NODE_SIZE, d: 2 * SPACING + NODE_SIZE, h: 1.8 }],
        60,
        20
    );
    const drawOrder = [...NODES].sort((left, right) => {
        const [leftX, leftY] = POSITIONS[left];
        const [rightX, rightY] = POSITIONS[right];
        return leftX + leftY - (rightX + rightY);
    });

    return (
        <Stage view={view} label="Breadth-first search on a graph">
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

function Side({ frame }: SimulationProps<Input, Frame>) {
    return (
        <>
            <p className="muted">Queue (front → back)</p>
            <div className="cells" style={{ marginBottom: 10 }}>
                {frame.queue.length === 0 ? <span className="cell is-dead">empty</span> : null}
                {frame.queue.map((node, index) => (
                    <span
                        key={node}
                        className={`cell ${index === frame.queue.length - 1 && frame.phase === "discover" ? "is-hot" : "is-live"}`}
                    >
                        {node}
                    </span>
                ))}
            </div>
            <p className="muted">Visit order</p>
            <div className="cells" style={{ marginBottom: 10 }}>
                {frame.visited.map(node => (
                    <span
                        key={node}
                        className={`cell ${node === frame.current ? "is-hot" : "is-good"}`}
                    >
                        {node}
                    </span>
                ))}
            </div>
            {NODES.map(node => (
                <div
                    key={node}
                    className={`stat-row${frame.edge?.[1] === node ? " is-active" : ""}`}
                >
                    <span>
                        {node}
                        <small>{frame.parent[node] ? `via ${frame.parent[node]}` : ""}</small>
                    </span>
                    <span className="stat-value">
                        {node in frame.distance ? frame.distance[node] : "–"}
                    </span>
                </div>
            ))}
        </>
    );
}

function Lab({ input, setInput }: LabProps<Input>) {
    return (
        <div className="lab-controls">
            <div className="lab-row">
                <label>Start</label>
                {NODES.map(node => (
                    <button
                        key={node}
                        className="button button-small"
                        aria-pressed={input.start === node}
                        onClick={() => setInput({ start: node })}
                    >
                        {node}
                    </button>
                ))}
            </div>
            <p className="muted">Start from G or E and watch the layers change shape.</p>
        </div>
    );
}

export const breadthFirstSearch: Lesson<Input, Frame> = {
    id: "breadth-first-search",
    title: "Breadth-First Search",
    chapterId: "graphs",
    summary: "Explore a graph in layers with a queue to get the fewest hops to every node.",
    complexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)", space: "O(V)" },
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
    defaultInput: { start: "A" },
    makeFrames,
    steps: [
        {
            title: "Ripples from a start",
            short: "Start",
            kind: "concept",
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
            title: "Take from the front",
            short: "Visit A",
            kind: "action",
            frame: 1,
            body: <p>The queue holds only A. Take it from the front and look at its roads.</p>,
        },
        {
            title: "Queue new neighbours",
            short: "Neighbours",
            kind: "action",
            frame: 3,
            body: (
                <p>
                    B and C have not been seen yet. Give them distance 1 and add them to the{" "}
                    <strong>back</strong> of the queue.
                </p>
            ),
            note: {
                label: "KEY IDEA",
                text: "Mark a node when it is queued, so it is never queued twice.",
            },
        },
        {
            title: "First in, first out",
            short: "FIFO",
            kind: "action",
            frame: 6,
            body: (
                <p>
                    B leaves the queue next, because it came in first. Its new neighbours D and E
                    get distance 2 and join behind C.
                </p>
            ),
        },
        {
            title: "Layer by layer",
            short: "Layers",
            kind: "action",
            frame: 10,
            body: (
                <p>
                    Every distance-1 node is visited before any distance-2 node. G is found from D
                    and gets distance 3. When E and F later see G, it is already marked.
                </p>
            ),
        },
        {
            title: "Fewest hops to everywhere",
            short: "Done",
            kind: "result",
            frame: 14,
            body: (
                <p>
                    The queue is empty. Each distance is the fewest roads from A, and the orange
                    edges form the shortest-path tree. Every node and edge is handled once:{" "}
                    <strong>O(V + E)</strong>.
                </p>
            ),
            note: {
                label: "LIMIT",
                text: "Fewest hops only. For weighted roads, use Dijkstra's algorithm.",
                tone: "warn",
            },
        },
    ],
    activeLines: frame =>
        ({ start: [1, 2], visit: [3, 4], discover: [5, 6, 7, 8], done: [3] })[frame.phase],
    describe: frame => {
        if (frame.phase === "start") return "Queue the start node with distance 0.";
        if (frame.phase === "visit") return `Take ${frame.current} from the front of the queue.`;
        if (frame.phase === "discover" && frame.edge)
            return `${frame.edge[1]} is new: distance ${frame.distance[frame.edge[1]]}, queued at the back.`;
        return `Queue empty. Visit order: ${frame.visited.join(" → ")}.`;
    },
    sideTitle: "Queue and distances",
    Scene,
    Side,
    Lab,
    quiz: [
        {
            question: "Which data structure makes BFS explore in layers?",
            options: ["A stack", "A queue", "A heap"],
            answer: 1,
            why: "First in, first out: nodes found earlier (closer) are visited earlier.",
        },
        {
            question: "What does BFS give you in an unweighted graph?",
            options: [
                "The fewest hops from the start to each node",
                "The cheapest weighted path",
                "A sorted list of nodes",
            ],
            answer: 0,
            why: "Nodes are reached in order of distance, so the first time is the shortest.",
        },
        {
            question: "Why mark a node when it is queued instead of when it is visited?",
            options: [
                "So it is not queued twice",
                "To make the queue sorted",
                "It makes no difference",
            ],
            answer: 0,
            why: "Two neighbours might both find it before it is visited.",
        },
    ],
};
