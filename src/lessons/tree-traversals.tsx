import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { GraphEdge, GraphNode } from "../components/iso/node-graph";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";
import { TREE_GAP, heapPosition } from "../components/iso/layout";

type Order = "pre" | "in" | "post" | "level";

type Input = { size: number };

type Frame = {
    order: Order | null;
    /** Heap-style node indexes in the order they were visited. */
    visited: number[];
    /** Finished visiting orders, for the side panel. */
    finished: Partial<Record<Order, number[]>>;
};

const WIDTH = 8;
const SIZE = 1.1;
const ORDERS: Order[] = ["pre", "in", "post", "level"];
const ORDER_NAMES: Record<Order, string> = {
    pre: "Pre-order",
    in: "In-order",
    post: "Post-order",
    level: "Level-order",
};

const nameOf = (index: number) => String.fromCharCode(65 + index);
const depthOf = (index: number) => Math.floor(Math.log2(index + 1));

function visitOrder(order: Order, size: number): number[] {
    const result: number[] = [];
    if (order === "level") {
        const queue = [0];
        while (queue.length > 0) {
            const node = queue.shift() as number;
            result.push(node);
            for (const child of [2 * node + 1, 2 * node + 2]) if (child < size) queue.push(child);
        }
        return result;
    }
    const walk = (node: number) => {
        if (node >= size) return;
        if (order === "pre") result.push(node);
        walk(2 * node + 1);
        if (order === "in") result.push(node);
        walk(2 * node + 2);
        if (order === "post") result.push(node);
    };
    walk(0);
    return result;
}

function makeFrames({ size }: Input): Frame[] {
    const frames: Frame[] = [{ order: null, visited: [], finished: {} }];
    const finished: Partial<Record<Order, number[]>> = {};
    for (const order of ORDERS) {
        const sequence = visitOrder(order, size);
        sequence.forEach((_, index) => {
            const visited = sequence.slice(0, index + 1);
            if (index === sequence.length - 1) finished[order] = visited;
            frames.push({ order, visited, finished: { ...finished } });
        });
    }
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const indexes = Array.from({ length: input.size }, (_, index) => index);
    const last = frame.visited[frame.visited.length - 1];
    const nodes: GraphNode[] = indexes.map(index => {
        let tone: BlockTone = frame.visited.includes(index) ? "good" : "plain";
        if (index === last && frame.visited.length < input.size) tone = "hot";
        return { id: index, at: heapPosition(index, WIDTH, SIZE), label: nameOf(index), tone };
    });
    const edges: GraphEdge[] = indexes
        .filter(index => index > 0)
        .map(index => ({ from: Math.floor((index - 1) / 2), to: index }));
    const height = depthOf(input.size - 1);
    const root = heapPosition(0, WIDTH, SIZE);
    return (
        <Stage
            label="Visiting every node of a tree"
            caption={frame.order ? ORDER_NAMES[frame.order] : "four orders"}
        >
            {Array.from({ length: height + 1 }, (_, depth) => (
                <FloorText
                    key={`depth-${depth}`}
                    at={[-1.4, depth * TREE_GAP.y + SIZE / 2, 0]}
                    text={`depth ${depth}`}
                    size={12}
                />
            ))}
            <NodeGraph nodes={nodes} edges={edges} size={SIZE} />
            {frame.visited.map((index, position) => {
                const [x, y] = heapPosition(index, WIDTH, SIZE);
                return (
                    <FloorText
                        key={`order-${index}`}
                        at={[x + SIZE / 2, y + SIZE + 0.45, 0]}
                        text={String(position + 1)}
                        size={13}
                        isAccent
                    />
                );
            })}
            {frame.order ? (
                <Tag
                    at={[root[0] + SIZE, root[1] + SIZE / 2, 0.6]}
                    text={frame.visited.map(nameOf).join(" ")}
                    offset={[110, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="Orders of visiting"
            badge={frame.order ? ORDER_NAMES[frame.order] : undefined}
            isHighlighted={panel === "orders"}
        >
            {ORDERS.map(order => (
                <StatRow
                    key={order}
                    label={ORDER_NAMES[order]}
                    value={(frame.finished[order] ?? []).map(nameOf).join(" ") || "–"}
                    isActive={frame.order === order}
                />
            ))}
            <p className="muted" style={{ marginTop: 8 }}>
                Each order visits all 7 nodes once: O(n).
            </p>
        </SidePanel>
    );
}

const ORDER_LINES: Record<Order, number[]> = {
    pre: [1, 2],
    in: [3, 4],
    post: [5, 6],
    level: [7, 8, 9, 10, 11],
};

const DEFAULT_INPUT: Input = { size: 7 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "tree-traversals");
const finishedFrame = (order: Order) =>
    at(frame => frame.order === order && frame.visited.length === DEFAULT_INPUT.size);

export const treeTraversals: Lesson<Input, Frame> = {
    id: "tree-traversals",
    pseudocode: [
        "preorder(node):",
        "    visit node, preorder(left), preorder(right)",
        "inorder(node):",
        "    inorder(left), visit node, inorder(right)",
        "postorder(node):",
        "    postorder(left), postorder(right), visit node",
        "levelorder(root):",
        "    queue = [root]",
        "    while queue is not empty:",
        "        node = dequeue(); visit node",
        "        enqueue node's children, left first",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Visit every node",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    A list has one obvious order. A tree does not: at each node you can handle the
                    node before its children, between them or after them. Each choice gives a
                    different, useful order.
                </p>
            ),
        },
        {
            title: "Pre-order",
            short: "Pre-order",
            kind: "step",
            badge: "Depth first",
            frame: finishedFrame("pre"),
            panel: "orders",
            body: (
                <p>
                    Visit the node <strong>first</strong>, then its left subtree, then its right
                    subtree: A B D E C F G. A parent always comes before its children.
                </p>
            ),
            note: {
                label: "GOOD FOR",
                text: "Copying a tree, or saving it so it can be rebuilt in the same shape.",
                tone: "idea",
            },
        },
        {
            title: "In-order",
            short: "In-order",
            kind: "step",
            badge: "Depth first",
            frame: finishedFrame("in"),
            body: (
                <p>
                    Left subtree, then the node, then the right subtree: D B E A F C G. The order
                    runs left to right across the drawing.
                </p>
            ),
            note: {
                label: "GOOD FOR",
                text: "A binary search tree: in-order gives its values in sorted order.",
                tone: "idea",
            },
        },
        {
            title: "Post-order",
            short: "Post-order",
            kind: "step",
            badge: "Depth first",
            frame: finishedFrame("post"),
            body: (
                <p>
                    Both subtrees first, the node <strong>last</strong>: D E B F G C A. A node is
                    only visited once everything below it is done.
                </p>
            ),
            note: {
                label: "GOOD FOR",
                text: "Deleting a tree, or adding up sizes from the leaves to the root.",
                tone: "idea",
            },
        },
        {
            title: "Level-order",
            short: "Level-order",
            kind: "step",
            badge: "Breadth first",
            frame: finishedFrame("level"),
            panel: "orders",
            body: (
                <p>
                    Visit by depth, left to right: A B C D E F G. A queue does it: take a node from
                    the front, visit it, and put its children at the back.
                </p>
            ),
            note: {
                label: "GOOD FOR",
                text: "Finding the nearest node with some property, such as the shallowest leaf.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => (frame.order ? ORDER_LINES[frame.order] : [1, 3, 5, 7]),
    Scene,
    Side,
};
