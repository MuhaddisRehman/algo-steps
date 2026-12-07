import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { FloorPoint } from "../components/iso/layout";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";
import { TREE_GAP, treeLayout } from "../components/iso/layout";

type Operation = { kind: "union" | "find" | "find-compress"; first: string; second?: string };

type Input = { names: string[]; operations: Operation[] };

type Phase = "start" | "union" | "find" | "compress";

type Frame = {
    phase: Phase;
    /** Each node's parent; a root is its own parent. */
    parent: Record<string, string>;
    /** Text of the operation that made this frame, such as "union(A, B)". */
    operation: string;
    /** Nodes walked by a find, from the start up to the root. */
    path: string[];
    /** The pointer just added by a union: [old root, new parent]. */
    linked: [string, string] | null;
};

function makeFrames({ names, operations }: Input): Frame[] {
    const parent: Record<string, string> = {};
    for (const name of names) parent[name] = name;
    const frames: Frame[] = [];
    const add = (
        phase: Phase,
        operation: string,
        path: string[] = [],
        linked: [string, string] | null = null
    ) => frames.push({ phase, parent: { ...parent }, operation, path, linked });
    const walk = (node: string): string[] => {
        const path = [node];
        while (parent[path[path.length - 1]] !== path[path.length - 1])
            path.push(parent[path[path.length - 1]]);
        return path;
    };

    add("start", "");
    for (const { kind, first, second } of operations) {
        if (kind === "union" && second) {
            const firstRoot = walk(first).pop() as string;
            const secondRoot = walk(second).pop() as string;
            if (firstRoot !== secondRoot) parent[firstRoot] = secondRoot;
            add("union", `union(${first}, ${second})`, [], [firstRoot, secondRoot]);
            continue;
        }
        const path = walk(first);
        add("find", `find(${first})`, path);
        if (kind === "find-compress") {
            const root = path[path.length - 1];
            for (const node of path) parent[node] = root;
            add("compress", `find(${first})`, path);
        }
    }
    return frames;
}

/** Places every tree of the forest side by side, roots at the back. */
function forestLayout(frame: Frame): Map<string, FloorPoint> {
    const names = Object.keys(frame.parent).sort();
    const children = (node: string | number) =>
        names.filter(name => frame.parent[name] === node && name !== node);
    const positions = new Map<string, FloorPoint>();
    let offset = 0;
    for (const root of names.filter(name => frame.parent[name] === name)) {
        const tree = treeLayout(root, children);
        let widest = 0;
        for (const [node, [x, y]] of tree) {
            positions.set(String(node), [x + offset, y]);
            widest = Math.max(widest, x);
        }
        offset += widest + TREE_GAP.x;
    }
    return positions;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const positions = forestLayout(frame);
    const names = Object.keys(frame.parent).sort();
    const nodes = names.map(name => {
        let tone: BlockTone = frame.parent[name] === name ? "tint" : "plain";
        if (frame.path.includes(name)) tone = "hot";
        if (frame.path[frame.path.length - 1] === name) tone = "good";
        if (frame.linked?.[0] === name) tone = "hot";
        return { id: name, at: positions.get(name) as FloorPoint, label: name, tone };
    });
    const edges = names
        .filter(name => frame.parent[name] !== name)
        .map(name => ({
            from: name,
            to: frame.parent[name],
            isDirected: true,
            isActive:
                (frame.linked?.[0] === name && frame.phase === "union") ||
                (frame.path.includes(name) && frame.path.includes(frame.parent[name])),
        }));
    const focus = frame.linked?.[0] ?? frame.path[0];
    let message = frame.operation;
    if (frame.phase === "find") message = `${frame.operation}: ${frame.path.join(" → ")}`;
    if (frame.phase === "compress") message = "everyone on the path points at the root";
    const anchor = focus ? positions.get(focus) : undefined;

    return (
        <Stage label="Groups stored as trees of parent pointers" caption="arrow = my parent">
            <NodeGraph nodes={nodes} edges={edges} />
            {message && anchor ? (
                <Tag
                    at={[anchor[0] + 0.55, anchor[1] + 0.55, 0.6]}
                    text={message}
                    offset={[80, 60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const names = Object.keys(frame.parent).sort();
    const roots = names.filter(name => frame.parent[name] === name);
    const rootOf = (name: string) => {
        let node = name;
        while (frame.parent[node] !== node) node = frame.parent[node];
        return node;
    };
    return (
        <SidePanel
            title="Who is with whom"
            badge={countLabel(roots.length, "group")}
            isHighlighted={panel === "groups"}
        >
            {roots.map(root => (
                <StatRow
                    key={root}
                    label={`Root ${root}`}
                    value={names.filter(name => rootOf(name) === root).join(" ")}
                    isActive={
                        frame.path[frame.path.length - 1] === root || frame.linked?.[1] === root
                    }
                />
            ))}
            <p className="muted">
                Parents: {names.map(name => `${name}→${frame.parent[name]}`).join("  ")}
            </p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    find: [1, 2, 3],
    union: [5, 6, 7],
    compress: [4],
};

const DEFAULT_INPUT: Input = {
    names: ["A", "B", "C", "D", "E", "F"],
    operations: [
        { kind: "union", first: "A", second: "B" },
        { kind: "find", first: "A" },
        { kind: "union", first: "C", second: "D" },
        { kind: "union", first: "A", second: "C" },
        { kind: "union", first: "E", second: "F" },
        { kind: "union", first: "D", second: "E" },
        { kind: "find-compress", first: "A" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "union-find");

export const unionFind: Lesson<Input, Frame> = {
    id: "union-find",
    pseudocode: [
        "find(x):",
        "    while parent[x] != x: x = parent[x]",
        "    return x",
        "    # compression: point the path at the root",
        "union(a, b):",
        "    ra = find(a), rb = find(b)",
        "    if ra != rb: parent[ra] = rb",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Are these two connected?",
            short: "Problem",
            kind: "problem",
            frame: 0,
            panel: "groups",
            body: (
                <p>
                    Links between six items arrive one at a time, and we keep asking: are these two
                    in the same group? <strong>Union-find</strong> answers fast. Each item starts
                    alone, as the root of its own tiny tree.
                </p>
            ),
        },
        {
            title: "Union",
            short: "Union",
            kind: "step",
            badge: "Union",
            frame: at(frame => frame.phase === "union" && frame.operation === "union(A, B)"),
            body: (
                <p>
                    To join A's group with B's, make A's root point at B's root. Now B is the root
                    of a group of two. Nothing else moves.
                </p>
            ),
        },
        {
            title: "Find",
            short: "Find",
            kind: "step",
            badge: "Find",
            frame: at(frame => frame.phase === "find"),
            body: (
                <p>
                    To find A's group, follow parent arrows until a node points at itself: A → B.
                    Two items are connected exactly when their walks end at the same root.
                </p>
            ),
        },
        {
            title: "Join two groups",
            short: "Join groups",
            kind: "step",
            badge: "Union",
            frame: at(frame => frame.phase === "union" && frame.operation === "union(A, C)"),
            panel: "groups",
            body: (
                <p>
                    After union(C, D), we ask for union(A, C). Their roots are B and D, so B now
                    points at D. One arrow merged two whole groups.
                </p>
            ),
        },
        {
            title: "The chains grow",
            short: "Long chain",
            kind: "step",
            badge: "Find",
            frame: at(frame => frame.phase === "union" && frame.operation === "union(D, E)"),
            body: (
                <p>
                    E and F form a group, then union(D, E) points D at F. A is now three arrows from
                    its root: A → B → D → F. Left alone, chains like this make every find slower.
                </p>
            ),
        },
        {
            title: "Path compression",
            short: "Compress",
            kind: "result",
            badge: "Speed-up",
            frame: TOUR.length - 1,
            panel: "groups",
            body: (
                <p>
                    While find(A) walks up to F, it points every node on the way straight at F. The
                    next find from A, B or D takes one step.
                </p>
            ),
            note: {
                label: "COST",
                text: "With compression and joining the smaller tree under the larger, each operation is almost O(1) on average.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
