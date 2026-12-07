import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { FloorText } from "../components/iso/floor-text";
import { DepthLabels, NODE_SIZE, heapSpot, heapTop, heapTree } from "./heap-tree";

/** A full binary tree stored like a heap: the children of slot i are 2i + 1 and 2i + 2. */
type Input = { values: number[] };

type Phase = "start" | "pick" | "greedy-done" | "reveal" | "best" | "done";

type Frame = {
    phase: Phase;
    greedyPath: number[];
    /** Best sum from each slot down to a leaf, once worked out. */
    best: Record<number, number>;
    bestPath: number[];
    /** Slot the frame is about. */
    node: number;
};

const sumOf = (values: number[], path: number[]) =>
    path.reduce((sum, index) => sum + values[index], 0);

function makeFrames({ values }: Input): Frame[] {
    const frames: Frame[] = [];
    const greedyPath = [0];
    const best: Record<number, number> = {};
    let bestPath: number[] = [];
    const isLeaf = (index: number) => 2 * index + 1 >= values.length;
    const add = (phase: Phase, node: number) =>
        frames.push({
            phase,
            greedyPath: [...greedyPath],
            best: { ...best },
            bestPath: [...bestPath],
            node,
        });

    add("start", 0);
    // greedy: always step to the bigger child
    let node = 0;
    while (!isLeaf(node)) {
        const left = 2 * node + 1;
        node = values[left] >= values[left + 1] ? left : left + 1;
        greedyPath.push(node);
        add("pick", node);
    }
    add("greedy-done", node);
    const biggest = values.reduce((top, value, index) => (value > values[top] ? index : top), 0);
    add("reveal", biggest);
    // looking at everything: best sum below each slot, from the leaves up
    for (let index = values.length - 1; index >= 0; index -= 1) {
        if (isLeaf(index)) {
            best[index] = values[index];
            continue;
        }
        const left = 2 * index + 1;
        best[index] = values[index] + Math.max(best[left], best[left + 1]);
        add("best", index);
    }
    bestPath = [0];
    while (!isLeaf(bestPath[bestPath.length - 1])) {
        const left = 2 * bestPath[bestPath.length - 1] + 1;
        bestPath.push(best[left] >= best[left + 1] ? left : left + 1);
    }
    add("done", 0);
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { values } = input;
    const isGreedyOver = frame.phase !== "start" && frame.phase !== "pick";
    const { nodes, edges } = heapTree(values, {
        id: index => index,
        look: index => {
            let tone: BlockTone = "plain";
            if (frame.greedyPath.includes(index)) tone = isGreedyOver ? "dark" : "hot";
            if (frame.phase === "reveal" && index === frame.node) tone = "hot";
            if (frame.phase === "best" && index === frame.node) tone = "hot";
            if (frame.bestPath.includes(index)) tone = "good";
            return { tone, z: index === frame.node && frame.phase === "pick" ? 0.4 : 0 };
        },
        isActiveEdge: (parent, child) =>
            (frame.bestPath.includes(parent) && frame.bestPath.includes(child)) ||
            (frame.bestPath.length === 0 &&
                frame.greedyPath.includes(parent) &&
                frame.greedyPath.includes(child)),
    });
    let message = "";
    if (frame.phase === "pick") message = `bigger child: ${values[frame.node]}`;
    if (frame.phase === "greedy-done") message = `greedy total: ${sumOf(values, frame.greedyPath)}`;
    if (frame.phase === "reveal") message = `${values[frame.node]} was never in view`;
    if (frame.phase === "best") message = `best from here: ${frame.best[frame.node]}`;
    if (frame.phase === "done") message = `best total: ${sumOf(values, frame.bestPath)}`;

    return (
        <Stage label="A walk down a tree, adding up the numbers" caption="go down, never back up">
            <DepthLabels count={values.length} />
            <NodeGraph nodes={nodes} edges={edges} />
            {Object.keys(frame.best)
                .map(Number)
                .filter(index => 2 * index + 1 < values.length)
                .map(index => {
                    const [x, y] = heapSpot(index);
                    return (
                        <FloorText
                            key={index}
                            at={[x + NODE_SIZE / 2, y + NODE_SIZE + 0.45, 0]}
                            text={`best ${frame.best[index]}`}
                            size={12}
                            isAccent={index === frame.node}
                        />
                    );
                })}
            {message ? (
                <Tag at={heapTop(frame.node)} text={message} offset={[80, -60]} isAccent />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const { values } = input;
    const isGreedyOver = frame.phase !== "start" && frame.phase !== "pick";
    return (
        <SidePanel title="Two walks" isHighlighted={panel === "walks"}>
            <StatRow
                label="Greedy"
                hint={frame.greedyPath.map(index => values[index]).join(" → ")}
                value={isGreedyOver ? sumOf(values, frame.greedyPath) : "…"}
                isActive={!isGreedyOver}
            />
            <StatRow
                label="Looking at everything"
                hint={frame.bestPath.map(index => values[index]).join(" → ") || "not yet"}
                value={frame.bestPath.length ? sumOf(values, frame.bestPath) : "…"}
                isActive={frame.bestPath.length > 0}
            />
            <p className="muted">Goal: the biggest total on a walk from the top to the bottom.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    pick: [2, 3],
    "greedy-done": [4],
    reveal: [4],
    best: [6, 7],
    done: [8],
};

const DEFAULT_INPUT: Input = { values: [5, 7, 3, 1, 2, 9, 8] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "when-greedy-fails");

export const whenGreedyFails: Lesson<Input, Frame> = {
    id: "when-greedy-fails",
    pseudocode: [
        "greedy(node):",
        "    while node has children:",
        "        node = its bigger child",
        "    return the sum along the way",
        "best(node):",
        "    if node is a leaf: return its value",
        "    return value + max(best(left), best(right))",
        "answer = best(root)",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Take the best on offer",
            short: "Idea",
            kind: "concept",
            frame: 0,
            panel: "walks",
            body: (
                <p>
                    Walk from the top of this tree to the bottom and collect the numbers on the way.
                    A <strong>greedy</strong> walker makes each choice by looking one step ahead:
                    always take the bigger child.
                </p>
            ),
        },
        {
            title: "The bigger number",
            short: "Pick 7",
            kind: "step",
            frame: at(frame => frame.phase === "pick" && frame.node === 1),
            body: (
                <p>
                    From 5 the choices are 7 and 3. Seven is bigger, so greedy goes left without a
                    second thought.
                </p>
            ),
        },
        {
            title: "Stuck with what is left",
            short: "Pick 2",
            kind: "step",
            frame: at(frame => frame.phase === "greedy-done"),
            panel: "walks",
            body: (
                <p>
                    Below 7 there is only 1 or 2. Greedy takes 2 and reaches the bottom with 5 + 7 +
                    2 = 14. It cannot go back up.
                </p>
            ),
        },
        {
            title: "What it never saw",
            short: "Missed",
            kind: "warning",
            badge: "Counterexample",
            frame: at(frame => frame.phase === "reveal"),
            body: (
                <p>
                    Under the 3 it turned down sat a 9. The walk 5 → 3 → 9 adds up to 17. The small
                    3 hid a big reward one level further down.
                </p>
            ),
        },
        {
            title: "Looking at everything",
            short: "Fix",
            kind: "idea",
            badge: "Fix",
            frame: at(frame => frame.phase === "best" && frame.node === 0),
            panel: "walks",
            body: (
                <p>
                    Work from the bottom up instead. The best walk below 7 is worth 7 + 2 = 9, and
                    below 3 it is 3 + 9 = 12. So the root's best is 5 + 12 = 17. Every option is
                    weighed before any choice is made.
                </p>
            ),
        },
        {
            title: "When greedy is right",
            short: "Rule",
            kind: "result",
            badge: "Rule of thumb",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Greedy is fast and simple, but only safe when you can prove a choice that looks
                    best now never closes off a better future, as with interval scheduling or
                    Huffman coding.
                </p>
            ),
            note: {
                label: "IF ONE TURNS UP",
                text: "A single counterexample like this one proves a greedy rule wrong. Then reach for dynamic programming or search.",
                tone: "warn",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
