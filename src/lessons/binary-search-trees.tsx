import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { SidePanel } from "../components/side-panel";
import { FloorEdge } from "../components/iso/floor-edge";
import { ChartIcon, LayersIcon } from "../components/icons";

type Input = { inserts: number[]; search: number };

type Phase = "start" | "compare" | "place" | "search" | "found";

type Frame = {
    nodes: number[];
    parent: Record<number, number>;
    phase: Phase;
    /** Value being inserted or searched for. */
    value: number | null;
    /** Node currently being compared against. */
    at: number | null;
    path: number[];
};

const X_GAP = 1.5;
const Y_GAP = 2.4;
const SIZE = 1.1;

function makeFrames({ inserts, search }: Input): Frame[] {
    const nodes: number[] = [];
    const parent: Record<number, number> = {};
    const left: Record<number, number> = {};
    const right: Record<number, number> = {};
    const frames: Frame[] = [];
    const add = (phase: Phase, value: number | null, at: number | null, path: number[]) =>
        frames.push({
            nodes: [...nodes],
            parent: { ...parent },
            phase,
            value,
            at,
            path: [...path],
        });

    add("start", null, null, []);
    for (const value of inserts) {
        let current: number | undefined = nodes[0];
        const path: number[] = [];
        while (current !== undefined) {
            path.push(current);
            add("compare", value, current, path);
            const next: number | undefined = value < current ? left[current] : right[current];
            if (next === undefined) {
                if (value < current) left[current] = value;
                else right[current] = value;
                parent[value] = current;
                break;
            }
            current = next;
        }
        nodes.push(value);
        add("place", value, value, path);
    }
    let current: number | undefined = nodes[0];
    const path: number[] = [];
    while (current !== undefined) {
        path.push(current);
        add(current === search ? "found" : "search", search, current, path);
        if (current === search) break;
        current = search < current ? left[current] : right[current];
    }
    return frames;
}

function depthOf(value: number, parent: Record<number, number>): number {
    let depth = 0;
    let current = value;
    while (parent[current] !== undefined) {
        current = parent[current];
        depth += 1;
    }
    return depth;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const sorted = [...input.inserts].sort((a, b) => a - b);
    const place = (value: number): [number, number] => [
        sorted.indexOf(value) * X_GAP,
        depthOf(value, frame.parent) * Y_GAP,
    ];
    const view = viewFor(
        [
            {
                x: -0.3,
                y: -0.3,
                z: 0,
                w: sorted.length * X_GAP + 0.3,
                d: 2 * Y_GAP + SIZE + 0.6,
                h: 2.2,
            },
        ],
        50,
        40
    );
    const drawOrder = [...frame.nodes].sort((a, b) => {
        const [ax, ay] = place(a);
        const [bx, by] = place(b);
        return ax + ay - (bx + by);
    });

    return (
        <Stage
            view={view}
            label="A binary search tree"
            caption="smaller to the left, larger to the right"
        >
            {frame.nodes
                .filter(value => frame.parent[value] !== undefined)
                .map(value => {
                    const [x, y] = place(value);
                    const [px, py] = place(frame.parent[value]);
                    const isOnPath =
                        frame.path.includes(value) && frame.path.includes(frame.parent[value]);
                    return (
                        <FloorEdge
                            key={`edge-${value}`}
                            from={[px + SIZE / 2, py + SIZE / 2, 0]}
                            to={[x + SIZE / 2, y + SIZE / 2, 0]}
                            isActive={isOnPath}
                        />
                    );
                })}
            {drawOrder.map(value => {
                const [x, y] = place(value);
                const isAt = frame.at === value;
                let tone: BlockTone = frame.path.includes(value) ? "tint" : "plain";
                if (isAt && frame.phase === "place") tone = "hot";
                if (isAt && (frame.phase === "compare" || frame.phase === "search")) tone = "dark";
                if (isAt && frame.phase === "found") tone = "good";
                return (
                    <Block
                        key={value}
                        x={x}
                        y={y}
                        z={isAt && frame.phase !== "place" ? 0.4 : 0}
                        w={SIZE}
                        d={SIZE}
                        h={0.6}
                        label={value}
                        tone={tone}
                    />
                );
            })}
            {frame.at !== null && frame.value !== null && frame.phase !== "place" ? (
                <Tag
                    at={[place(frame.at)[0] + SIZE, place(frame.at)[1] + SIZE / 2, 1]}
                    text={
                        frame.phase === "found"
                            ? `found ${frame.value}`
                            : `${frame.value} ${frame.value < frame.at ? "<" : ">"} ${frame.at}: go ${frame.value < frame.at ? "left" : "right"}`
                    }
                    offset={[70, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const height = frame.nodes.reduce(
        (max, value) => Math.max(max, depthOf(value, frame.parent) + 1),
        0
    );
    return (
        <>
            <SidePanel
                title="Path taken"
                badge={`${frame.path.length} ${frame.path.length === 1 ? "compare" : "compares"}`}
                icon={<LayersIcon size={15} />}
                isHighlighted={panel === "path"}
            >
                <p className="panel-status">
                    <strong>
                        {frame.value === null
                            ? "Empty tree"
                            : `${frame.phase === "search" || frame.phase === "found" ? "Searching for" : "Inserting"} ${frame.value}`}
                    </strong>
                </p>
                <div className="history">
                    {frame.path.map((value, index) => (
                        <span key={`${value}-${index}`} className="history-chip">
                            {index > 0 ? <i>→</i> : null}
                            <b>{value}</b>
                        </span>
                    ))}
                </div>
            </SidePanel>
            <SidePanel
                title="Tree shape"
                icon={<ChartIcon size={15} />}
                isHighlighted={panel === "shape"}
            >
                <div className="stat-row">
                    <span>Nodes</span>
                    <span className="stat-value">
                        {frame.nodes.length} / {input.inserts.length}
                    </span>
                </div>
                <div className="stat-row is-active">
                    <span>
                        Height<small>most compares a search can need</small>
                    </span>
                    <span key={height} className="stat-value tick">
                        {height}
                    </span>
                </div>
                <div className="stat-row">
                    <span>
                        In order<small>left, node, right</small>
                    </span>
                    <span className="stat-value">
                        {[...frame.nodes].sort((a, b) => a - b).join(" ")}
                    </span>
                </div>
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    compare: [2, 3, 4],
    place: [5],
    search: [7, 8, 9],
    found: [8],
};

export const binarySearchTrees: Lesson<Input, Frame> = {
    id: "binary-search-trees",
    pseudocode: [
        "insert(root, value):",
        "    node = root",
        "    while node has the child on value's side:",
        "        node = value < node ? node.left : node.right",
        "    attach value as that child",
        "search(root, value):",
        "    node = root",
        "    while node and node.value != value:",
        "        node = value < node ? node.left : node.right",
    ],
    input: { inserts: [50, 30, 70, 20, 40, 60, 80], search: 60 },
    makeFrames,
    steps: [
        {
            title: "One rule at every node",
            short: "The rule",
            kind: "concept",
            frame: 0,
            body: (
                <p>
                    Every node keeps smaller values in its left subtree and larger values in its
                    right subtree. That single rule makes the whole tree searchable.
                </p>
            ),
        },
        {
            title: "The first value is the root",
            short: "Root",
            kind: "step",
            frame: 1,
            body: <p>50 arrives first, so it becomes the root. Every later value starts here.</p>,
        },
        {
            title: "Compare and turn",
            short: "Insert",
            kind: "step",
            frame: 8,
            panel: "path",
            body: (
                <p>
                    20 is smaller than 50, so go left; smaller than 30, so go left again. The spot
                    is empty, so 20 is attached there.
                </p>
            ),
        },
        {
            title: "A balanced shape",
            short: "Built",
            kind: "result",
            frame: 17,
            panel: "shape",
            body: (
                <p>
                    Seven values, height three. Reading the tree left to right gives the values in
                    sorted order.
                </p>
            ),
        },
        {
            title: "Search for 60",
            short: "Search",
            kind: "step",
            frame: 19,
            body: (
                <p>
                    60 is larger than 50, so the whole left half is skipped with one compare. Next,
                    60 is smaller than 70: go left.
                </p>
            ),
        },
        {
            title: "Found in three compares",
            short: "Found",
            kind: "result",
            frame: 20,
            panel: "path",
            body: (
                <p>
                    Each compare drops a whole subtree, so search costs the tree's height. When the
                    tree is balanced that is <strong>O(log n)</strong>.
                </p>
            ),
        },
        {
            title: "When the order goes wrong",
            short: "Cost",
            kind: "cost",
            frame: 20,
            body: (
                <p>
                    Insert already-sorted values and every node goes right. The tree turns into a
                    chain of height n, and search becomes <strong>O(n)</strong>.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: "Balanced trees (AVL, red-black) rotate nodes to keep the height near log n.",
                tone: "warn",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
