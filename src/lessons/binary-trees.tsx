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

type Input = { levels: number; subtreeRoot: number; untidy: number[] };

type Phase = "pair" | "grow" | "depth" | "subtree" | "count" | "untidy";

type Frame = {
    /** Heap-style indexes of the nodes drawn: the children of i are 2i + 1 and 2i + 2. */
    visible: number[];
    /** Nodes picked out by this view. */
    marked: number[];
    phase: Phase;
};

const WIDTH = 14;
const SIZE = 1.1;

const nameOf = (index: number) => String.fromCharCode(65 + index);
const depthOf = (index: number) => Math.floor(Math.log2(index + 1));
const parentOf = (index: number) => Math.floor((index - 1) / 2);

/** Every node below `root` (itself included) among `visible`. */
function subtree(root: number, visible: number[]): number[] {
    const result: number[] = [];
    const visit = (index: number) => {
        if (!visible.includes(index)) return;
        result.push(index);
        visit(2 * index + 1);
        visit(2 * index + 2);
    };
    visit(root);
    return result;
}

function makeFrames({ levels, subtreeRoot, untidy }: Input): Frame[] {
    const frames: Frame[] = [];
    const all = Array.from({ length: 2 ** levels - 1 }, (_, index) => index);
    frames.push({ visible: [0, 1, 2], marked: [0], phase: "pair" });
    for (let depth = 2; depth < levels; depth += 1) {
        const visible = all.filter(index => depthOf(index) <= depth);
        frames.push({
            visible,
            marked: visible.filter(index => depthOf(index) === depth),
            phase: "grow",
        });
    }
    // the longest path from the root: always step to the left child
    const path: number[] = [];
    for (let index = 0; index < all.length; index = 2 * index + 1) path.push(index);
    frames.push({ visible: all, marked: path, phase: "depth" });
    frames.push({ visible: all, marked: subtree(subtreeRoot, all), phase: "subtree" });
    frames.push({
        visible: all,
        marked: all.filter(index => depthOf(index) === levels - 1),
        phase: "count",
    });
    // in an untidy tree, pick out the nodes with only one child
    const childCount = (index: number) =>
        [2 * index + 1, 2 * index + 2].filter(child => untidy.includes(child)).length;
    frames.push({
        visible: untidy,
        marked: untidy.filter(index => childCount(index) === 1),
        phase: "untidy",
    });
    return frames;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const height = Math.max(...frame.visible.map(depthOf));
    const nodes: GraphNode[] = frame.visible.map(index => {
        let tone: BlockTone = "plain";
        if (frame.marked.includes(index)) tone = frame.phase === "count" ? "good" : "tint";
        if (frame.phase === "pair" && index === 0) tone = "hot";
        if (frame.phase === "subtree" && index === frame.marked[0]) tone = "hot";
        return { id: index, at: heapPosition(index, WIDTH, SIZE), label: nameOf(index), tone };
    });
    const edges: GraphEdge[] = frame.visible
        .filter(index => index > 0)
        .map(index => ({
            from: parentOf(index),
            to: index,
            isActive: frame.marked.includes(index) && frame.marked.includes(parentOf(index)),
        }));
    const root = heapPosition(0, WIDTH, SIZE);
    let message = "";
    if (frame.phase === "pair") message = "A is the parent of B and C";
    if (frame.phase === "depth") message = `height ${height}: the longest path down`;
    if (frame.phase === "subtree") message = `B and everything below it`;
    if (frame.phase === "count") message = `${frame.marked.length} leaves on the last level`;
    if (frame.phase === "untidy") message = "one child, or none, is allowed";
    return (
        <Stage label="A binary tree" caption="each node has at most two children">
            {Array.from({ length: height + 1 }, (_, depth) => (
                <FloorText
                    key={`depth-${depth}`}
                    at={[-1.4, depth * TREE_GAP.y + SIZE / 2, 0]}
                    text={`depth ${depth}`}
                    size={12}
                    isAccent={frame.phase === "depth"}
                />
            ))}
            <NodeGraph nodes={nodes} edges={edges} size={SIZE} />
            {message ? (
                <Tag
                    at={[root[0] + SIZE, root[1] + SIZE / 2, 0.6]}
                    text={message}
                    offset={[110, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const height = Math.max(...frame.visible.map(depthOf));
    const isLeaf = (index: number) =>
        !frame.visible.includes(2 * index + 1) && !frame.visible.includes(2 * index + 2);
    return (
        <SidePanel
            title="This tree"
            badge={`${frame.visible.length} nodes`}
            isHighlighted={panel === "tree"}
        >
            <StatRow
                label="Height"
                hint="edges on the longest path"
                value={height}
                tickOn={height}
            />
            <StatRow
                label="Leaves"
                hint="no children"
                value={frame.visible.filter(isLeaf).length}
            />
            {Array.from({ length: height + 1 }, (_, depth) => (
                <StatRow
                    key={depth}
                    label={`Depth ${depth}`}
                    hint={`room for ${2 ** depth}`}
                    value={frame.visible.filter(index => depthOf(index) === depth).length}
                    isActive={frame.phase === "count"}
                />
            ))}
        </SidePanel>
    );
}

const DEFAULT_INPUT: Input = { levels: 4, subtreeRoot: 1, untidy: [0, 1, 2, 3, 4, 7, 10] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "binary-trees");

export const binaryTrees: Lesson<Input, Frame> = {
    id: "binary-trees",
    pseudocode: [
        "node:",
        "    value",
        "    left   # a node or nothing",
        "    right  # a node or nothing",
        "height(node):",
        "    if node is nothing: return -1",
        "    return 1 + max(height(left), height(right))",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "One node, two children",
            short: "Node",
            kind: "concept",
            frame: at(frame => frame.phase === "pair"),
            body: (
                <p>
                    A <strong>binary tree</strong> is made of nodes. Each node holds a value and
                    points to at most two children, a <strong>left</strong> and a{" "}
                    <strong>right</strong>. A is the parent here; B and C are its children.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A family tree drawn upside down: the root at the top, branches going down.",
                tone: "idea",
            },
        },
        {
            title: "It keeps branching",
            short: "Branching",
            kind: "concept",
            frame: at(frame => frame.phase === "grow" && frame.visible.length === 15),
            body: (
                <p>
                    Children have children of their own. The top node, A, is the{" "}
                    <strong>root</strong>. Nodes with no children, H to O, are{" "}
                    <strong>leaves</strong>.
                </p>
            ),
        },
        {
            title: "Depth and height",
            short: "Depth",
            kind: "step",
            badge: "Measure",
            frame: at(frame => frame.phase === "depth"),
            panel: "tree",
            body: (
                <p>
                    A node's <strong>depth</strong> is how many edges lie between it and the root: A
                    is at depth 0, H at depth 3. The tree's <strong>height</strong> is its deepest
                    depth, here 3.
                </p>
            ),
        },
        {
            title: "Trees inside trees",
            short: "Subtree",
            kind: "concept",
            frame: at(frame => frame.phase === "subtree"),
            body: (
                <p>
                    B with everything below it is a tree too: a <strong>subtree</strong>. That is
                    why tree code is so often recursive: handle the node, then call the same code on
                    the left and right subtrees.
                </p>
            ),
        },
        {
            title: "How much fits",
            short: "Growth",
            kind: "step",
            badge: "Growth",
            frame: at(frame => frame.phase === "count"),
            panel: "tree",
            body: (
                <p>
                    Each level can hold twice as many nodes as the one above: 1, 2, 4, 8. A full
                    tree of height h holds 2<sup>h+1</sup> − 1 nodes, so 15 nodes need only height
                    3.
                </p>
            ),
            note: {
                label: "REMEMBER",
                text: "A full tree of n nodes is only about log₂ n tall.",
                tone: "idea",
            },
        },
        {
            title: "Not always tidy",
            short: "Untidy",
            kind: "warning",
            frame: TOUR.length - 1,
            panel: "tree",
            body: (
                <p>
                    Real trees have gaps. D has only a left child, E only a right child, and C has
                    none. A tree can even lean to one side until it looks like a list, and then it
                    is as tall as it has nodes.
                </p>
            ),
        },
    ],
    activeLines: frame =>
        frame.phase === "depth" || frame.phase === "count" ? [5, 6, 7] : [1, 2, 3, 4],
    Scene,
    Side,
};
