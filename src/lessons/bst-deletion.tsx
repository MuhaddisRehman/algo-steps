import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { FloorPoint } from "../components/iso/layout";
import type { GraphEdge, GraphNode } from "../components/iso/node-graph";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { binaryTreeLayout } from "../components/iso/layout";

type Input = { inserts: number[]; deletions: number[] };

type Phase = "start" | "target" | "leaf" | "splice" | "successor" | "replace" | "done";

type Links = Record<number, number | undefined>;

type Frame = {
    root: number | undefined;
    left: Links;
    right: Links;
    phase: Phase;
    target: number | null;
    successor: number | null;
    /** The node just taken out, drawn faded where it stood. */
    ghost: { value: number; at: FloorPoint } | null;
};

const SIZE = 1.1;

function layout(frame: Pick<Frame, "root" | "left" | "right">) {
    return binaryTreeLayout(
        frame.root,
        node => frame.left[node as number],
        node => frame.right[node as number]
    );
}

function makeFrames({ inserts, deletions }: Input): Frame[] {
    let root: number | undefined;
    const left: Links = {};
    const right: Links = {};
    const frames: Frame[] = [];
    const add = (
        phase: Phase,
        target: number | null = null,
        successor: number | null = null,
        ghost: Frame["ghost"] = null
    ) =>
        frames.push({
            root,
            left: { ...left },
            right: { ...right },
            phase,
            target,
            successor,
            ghost,
        });
    const parentOf = (value: number): number | undefined => {
        let node = root;
        let parent: number | undefined;
        while (node !== undefined && node !== value) {
            parent = node;
            node = value < node ? left[node] : right[node];
        }
        return parent;
    };
    /** Point whatever pointed at `old` (a parent's link or the root) at `replacement`. */
    const relink = (old: number, replacement: number | undefined) => {
        const parent = parentOf(old);
        if (parent === undefined) root = replacement;
        else if (left[parent] === old) left[parent] = replacement;
        else right[parent] = replacement;
    };
    const positionOf = (value: number) => layout({ root, left, right }).get(value) as FloorPoint;

    for (const value of inserts) {
        if (root === undefined) {
            root = value;
            continue;
        }
        let node = root;
        for (;;) {
            const side = value < node ? left : right;
            const next = side[node];
            if (next === undefined) {
                side[node] = value;
                break;
            }
            node = next;
        }
    }
    add("start");

    for (const value of deletions) {
        add("target", value);
        const at = positionOf(value);
        const leftChild = left[value];
        const rightChild = right[value];
        if (leftChild === undefined && rightChild === undefined) {
            relink(value, undefined);
            add("leaf", value, null, { value, at });
        } else if (leftChild === undefined || rightChild === undefined) {
            relink(value, leftChild ?? rightChild);
            delete left[value];
            delete right[value];
            add("splice", value, null, { value, at });
        } else {
            let successor = rightChild;
            while (left[successor] !== undefined) successor = left[successor] as number;
            add("successor", value, successor);
            // the successor's right subtree takes its old place, then it takes the target's place
            relink(successor, right[successor]);
            left[successor] = left[value];
            right[successor] = right[value];
            relink(value, successor);
            delete left[value];
            delete right[value];
            add("replace", value, successor, { value, at: [at[0], at[1] - 2] });
        }
    }
    add("done");
    return frames;
}

function inOrder(frame: Frame): number[] {
    const result: number[] = [];
    const visit = (node: number | undefined) => {
        if (node === undefined) return;
        visit(frame.left[node]);
        result.push(node);
        visit(frame.right[node]);
    };
    visit(frame.root);
    return result;
}

function caseOf(frame: Frame): string {
    if (frame.phase === "leaf") return "no children: just remove it";
    if (frame.phase === "splice") return "one child: it moves up";
    if (frame.phase === "successor") return `two children: stand-in ${frame.successor}`;
    if (frame.phase === "replace") return `${frame.successor} takes ${frame.target}'s place`;
    if (frame.phase === "target") return `delete ${frame.target}`;
    return frame.phase === "done" ? "still a search tree" : "three cases";
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const positions = layout(frame);
    const values = [...positions.keys()] as number[];
    const nodes: GraphNode[] = values.map(value => {
        let tone: BlockTone = "plain";
        if (value === frame.target) tone = "hot";
        if (value === frame.successor) tone = frame.phase === "replace" ? "good" : "tint";
        return { id: value, at: positions.get(value) as FloorPoint, label: value, tone };
    });
    const edges: GraphEdge[] = values.flatMap(value =>
        [frame.left[value], frame.right[value]]
            .filter((child): child is number => child !== undefined)
            .map(child => ({ from: value, to: child, isActive: child === frame.successor }))
    );
    const focus = frame.target ?? frame.root;
    const anchor = (focus !== undefined && positions.get(focus)) || frame.ghost?.at || [0, 0];
    return (
        <Stage label="Deleting from a binary search tree" caption="smaller left, bigger right">
            <NodeGraph nodes={nodes} edges={edges} size={SIZE} />
            {frame.ghost ? (
                <Block
                    key={`ghost-${frame.ghost.value}`}
                    x={frame.ghost.at[0]}
                    y={frame.ghost.at[1]}
                    z={0.9}
                    w={SIZE}
                    d={SIZE}
                    h={0.6}
                    label={frame.ghost.value}
                    tone="faded"
                />
            ) : null}
            <Tag
                at={[anchor[0] + SIZE, anchor[1] + SIZE / 2, 0.6]}
                text={caseOf(frame)}
                offset={[100, -60]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const values = inOrder(frame);
    return (
        <SidePanel
            title="Removing a node"
            badge={`${values.length} nodes`}
            isHighlighted={panel === "removing"}
        >
            <StatRow label="Deleting" value={frame.target ?? "–"} />
            <StatRow label="Case" value={caseOf(frame)} isActive={frame.target !== null} />
            <StatRow label="In order" hint="must stay sorted" value={values.join(" ")} />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    target: [1],
    leaf: [2],
    splice: [3],
    successor: [4, 5],
    replace: [6, 7],
    done: [1],
};

const DEFAULT_INPUT: Input = { inserts: [50, 30, 70, 20, 40, 60, 80, 65], deletions: [20, 30, 50] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "bst-deletion");

export const bstDeletion: Lesson<Input, Frame> = {
    id: "bst-deletion",
    pseudocode: [
        "delete(value): find its node",
        "    no children: unlink it from its parent",
        "    one child: link the parent straight to that child",
        "    two children:",
        "        successor = leftmost node of the right subtree",
        "        unlink successor (its right child moves up)",
        "        put successor where the node was",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Three cases",
            short: "The task",
            kind: "problem",
            frame: 0,
            panel: "removing",
            body: (
                <p>
                    Removing a value must leave a valid search tree: smaller on the left, bigger on
                    the right, everywhere. How hard that is depends on how many children the node
                    has: none, one or two.
                </p>
            ),
        },
        {
            title: "No children",
            short: "Leaf",
            kind: "step",
            badge: "Case one",
            frame: at(frame => frame.phase === "leaf"),
            body: (
                <p>
                    20 is a leaf. Nothing hangs below it, so its parent 30 simply forgets it. No
                    other node moves.
                </p>
            ),
        },
        {
            title: "One child",
            short: "One child",
            kind: "step",
            badge: "Case two",
            frame: at(frame => frame.phase === "splice"),
            body: (
                <p>
                    30 now has one child, 40. Link 50 straight to 40 and 30 drops out. Everything
                    under 40 was already bigger than 30 and smaller than 50, so order holds.
                </p>
            ),
        },
        {
            title: "Two children: find a stand-in",
            short: "Successor",
            kind: "step",
            badge: "Case three",
            frame: at(frame => frame.phase === "successor"),
            body: (
                <p>
                    50 has two children, so neither can simply move up. Use its{" "}
                    <strong>successor</strong>, the next bigger value: step right once, then left as
                    far as possible. That is 60.
                </p>
            ),
        },
        {
            title: "Swap it in",
            short: "Replace",
            kind: "step",
            badge: "Case three",
            frame: at(frame => frame.phase === "replace"),
            body: (
                <p>
                    60 has no left child (it was the leftmost), so taking it out is case one or two:
                    its right child 65 moves up. Then 60 takes 50's place as the new root.
                </p>
            ),
        },
        {
            title: "Still in order",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "removing",
            body: (
                <p>
                    Read left to right: 40 60 65 70 80, still sorted. 60 is bigger than everything
                    on the left and smaller than everything left on the right, which is why it was
                    the right stand-in.
                </p>
            ),
            note: {
                label: "COST",
                text: "One walk down to the node and one to its successor: O(height).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
