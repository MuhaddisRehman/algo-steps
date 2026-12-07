import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorEdge } from "../components/iso/floor-edge";

type Input = {
    inserts: number[];
    search: number;
    /** A value that is not in the tree, searched for and then inserted. */
    missing: number;
};

type Phase = "start" | "compare" | "place" | "search" | "found" | "miss";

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

function makeFrames({ inserts, search, missing }: Input): Frame[] {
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

    const insert = (value: number) => {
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
    };
    const find = (value: number) => {
        let current: number | undefined = nodes[0];
        const path: number[] = [];
        while (current !== undefined) {
            path.push(current);
            if (current === value) {
                add("found", value, current, path);
                return;
            }
            const next: number | undefined = value < current ? left[current] : right[current];
            add(next === undefined ? "miss" : "search", value, current, path);
            current = next;
        }
    };

    add("start", null, null, []);
    inserts.forEach(insert);
    find(search);
    find(missing);
    insert(missing);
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

function tagText(value: number, node: number, phase: Phase): string {
    if (phase === "found") return `found ${value}`;
    const side = value < node ? "left" : "right";
    if (phase === "miss") return `${value}: no ${side} child of ${node}, not here`;
    return `${value} ${value < node ? "<" : ">"} ${node}: go ${side}`;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const sorted = [...input.inserts, input.missing].sort((a, b) => a - b);
    const place = (value: number): [number, number] => [
        sorted.indexOf(value) * X_GAP,
        depthOf(value, frame.parent) * Y_GAP,
    ];
    const drawOrder = [...frame.nodes].sort((a, b) => {
        const [ax, ay] = place(a);
        const [bx, by] = place(b);
        return ax + ay - (bx + by);
    });

    return (
        <Stage label="A binary search tree" caption="smaller to the left, larger to the right">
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
                if (isAt && frame.phase === "miss") tone = "faded";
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
                    text={tagText(frame.value, frame.at, frame.phase)}
                    offset={[70, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const isSearch = frame.phase === "search" || frame.phase === "found" || frame.phase === "miss";
    const height = frame.nodes.reduce(
        (max, value) => Math.max(max, depthOf(value, frame.parent) + 1),
        0
    );
    return (
        <>
            <SidePanel
                title="Path taken"
                badge={countLabel(frame.path.length, "compare")}
                isHighlighted={panel === "path"}
            >
                <p className="panel-status">
                    <strong>
                        {frame.value === null
                            ? "Empty tree"
                            : `${isSearch ? "Searching for" : "Inserting"} ${frame.value}`}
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
            <SidePanel title="Tree shape" isHighlighted={panel === "shape"}>
                <StatRow label="Nodes" value={frame.nodes.length} />
                <StatRow
                    label="Height"
                    hint="most compares a search can need"
                    value={height}
                    tickOn={height}
                    isActive
                />
                <StatRow
                    label="In order"
                    hint="left, node, right"
                    value={[...frame.nodes].sort((a, b) => a - b).join(" ")}
                />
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
    miss: [8, 9],
};

const DEFAULT_INPUT: Input = { inserts: [50, 30, 70, 20, 40, 60, 80], search: 60, missing: 45 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "binary-search-trees");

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
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Smaller left, bigger right",
            short: "The rule",
            kind: "concept",
            frame: at(frame => frame.phase === "place" && frame.value === 80),
            panel: "shape",
            body: (
                <p>
                    A <strong>binary search tree</strong> keeps one rule at every node: smaller
                    values live in its left subtree, bigger values in its right subtree. 50 is the
                    root, so 20, 30 and 40 are on its left and 60, 70 and 80 on its right.
                </p>
            ),
            note: {
                label: "NOTICE",
                text: "The rule holds for whole subtrees, not just for a node's two children.",
            },
        },
        {
            title: "Search",
            short: "Search",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "found"),
            panel: "path",
            body: (
                <p>
                    To find 60, start at the root. 60 is bigger than 50, so the whole left half is
                    skipped. 60 is smaller than 70, so go left: there it is, after three compares.
                </p>
            ),
            note: {
                label: "COST",
                text: "One compare per level: a search costs the height of the tree.",
                tone: "scale",
            },
        },
        {
            title: "A miss",
            short: "Miss",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "miss"),
            body: (
                <p>
                    Search for 45: smaller than 50, go left; bigger than 30, go right; bigger than
                    40, go right. 40 has no right child, so 45 is not in the tree. A miss costs no
                    more than a hit.
                </p>
            ),
        },
        {
            title: "Insert",
            short: "Insert",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "place" && frame.value === 45),
            panel: "path",
            body: (
                <p>
                    Inserting is a search that ends in a gap. 45 follows the same path, 50, 30, 40,
                    and is attached as 40's right child. Nothing else moves.
                </p>
            ),
        },
        {
            title: "In order means sorted",
            short: "Sorted",
            kind: "concept",
            badge: "Property",
            frame: TOUR.length - 1,
            panel: "shape",
            body: (
                <p>
                    Visit left subtree, node, right subtree, and the values come out sorted: 20 30
                    40 45 50 60 70 80. The tree is a sorted list that is cheap to search and to
                    insert into.
                </p>
            ),
        },
        {
            title: "It depends on the shape",
            short: "Shape",
            kind: "warning",
            frame: TOUR.length - 1,
            body: (
                <p>
                    This tree is bushy, so its height is about log₂ n. Insert 10, 20, 30, 40 in that
                    order and every node goes right: a chain of height n, and search becomes{" "}
                    <strong>O(n)</strong>.
                </p>
            ),
            note: {
                label: "NEXT",
                text: "Balanced trees rotate nodes to keep the height near log n, whatever the order.",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
