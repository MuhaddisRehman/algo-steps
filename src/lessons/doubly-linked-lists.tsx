import type { Lesson, SimulationProps } from "./types";
import type { ChainLink, ChainNode } from "../components/iso/node-chain";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeChain } from "../components/iso/node-chain";
import { FloorText } from "../components/iso/floor-text";
import { CHAIN } from "../components/iso/chain-geometry";

type ListNode = { id: number; value: number };

type Input = { values: number[]; remove: number; append: number };

type Phase = "start" | "back" | "hold" | "unlink" | "removed" | "new-node" | "append" | "done";

type Frame = {
    nodes: ListNode[];
    phase: Phase;
    cursor: number | null;
    /** Node being taken out or added. */
    special: number | null;
    hops: number;
};

const LANE = 0.2;
const SIDE_Y = -1.7;

function makeFrames({ values, remove, append }: Input): Frame[] {
    let nodes: ListNode[] = values.map((value, index) => ({ id: index + 1, value }));
    const frames: Frame[] = [];
    let hops = 0;
    const add = (phase: Phase, cursor: number | null = null, special: number | null = null) =>
        frames.push({ nodes: [...nodes], phase, cursor, special, hops });

    add("start");
    // walk backwards from the tail by following prev pointers
    for (let index = nodes.length - 1; index >= 0; index -= 1) {
        add("back", nodes[index].id);
        hops += 1;
    }
    hops = 0;
    const held = nodes.find(node => node.value === remove);
    if (held) {
        add("hold", held.id);
        // its neighbours point past it in both directions
        add("unlink", null, held.id);
        nodes = nodes.filter(node => node.id !== held.id);
        add("removed");
    }
    const fresh: ListNode = { id: 100, value: append };
    nodes = [...nodes, fresh];
    add("new-node", null, fresh.id);
    add("append", null, fresh.id);
    add("done");
    return frames;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const { phase, special } = frame;
    const isUnlink = phase === "unlink";
    const isNew = phase === "new-node";
    const linked = frame.nodes.filter(node => !(isUnlink || isNew) || node.id !== special);
    const nodes: ChainNode[] = frame.nodes.map((node, index) => {
        const isSpecial = node.id === special;
        let tone: ChainNode["tone"] = "plain";
        if (node.id === frame.cursor) tone = phase === "hold" ? "hot" : "tint";
        if (isSpecial) tone = isUnlink ? "faded" : "hot";
        return {
            id: node.id,
            label: node.value,
            x: index * CHAIN.gap,
            y: isSpecial && (isUnlink || isNew) ? SIDE_Y : 0,
            z: isSpecial && (isUnlink || isNew) ? 0.5 : 0,
            tone,
        };
    });
    const position = special === null ? -1 : frame.nodes.findIndex(node => node.id === special);
    const before = frame.nodes[position - 1];
    const after = frame.nodes[position + 1];
    const isBypass = (from: number, to: number) =>
        isUnlink &&
        before !== undefined &&
        after !== undefined &&
        [before.id, after.id].includes(from) &&
        [before.id, after.id].includes(to);
    const links: ChainLink[] = [];
    linked.forEach((node, index) => {
        const next = linked[index + 1];
        const isFresh = phase === "append" && next?.id === special;
        links.push({
            from: node.id,
            to: next ? next.id : null,
            lane: LANE,
            isActive: isFresh || (next !== undefined && isBypass(node.id, next.id)),
        });
        if (next)
            links.push({
                from: next.id,
                to: node.id,
                lane: LANE,
                isActive:
                    isFresh ||
                    isBypass(next.id, node.id) ||
                    (phase === "back" && node.id === frame.cursor),
            });
    });
    const first = linked[0];
    if (first) links.push({ from: first.id, to: null, lane: -LANE, nullSide: "left" });
    if (special !== null && (isUnlink || isNew)) {
        if (before)
            links.push({ from: special, to: before.id, isFaded: isUnlink, isActive: isNew });
        if (after) links.push({ from: special, to: after.id, isFaded: true });
        else links.push({ from: special, to: null, nullSide: "right" });
    }
    const top = (id: number): [number, number, number] => {
        const node = nodes.find(item => item.id === id);
        return [
            (node?.x ?? 0) + CHAIN.width / 2,
            (node?.y ?? 0) + 0.5,
            (node?.z ?? 0) + CHAIN.height,
        ];
    };
    const head = linked[0];
    const tail = linked[linked.length - 1];

    return (
        <Stage
            label="A doubly linked list"
            caption="each node knows the next one and the one before"
        >
            <NodeChain nodes={nodes} links={links} />
            <FloorText at={[-1.8, 2.2, 0]} text="DOUBLY LINKED LIST" size={13} />
            {head ? <Tag at={top(head.id)} text="head" offset={[-40, -50]} /> : null}
            {tail ? (
                <Tag
                    at={top(tail.id)}
                    text="tail"
                    offset={[40, -50]}
                    isAccent={phase === "append"}
                />
            ) : null}
            {frame.cursor !== null ? (
                <Tag at={top(frame.cursor)} text="cur" offset={[0, -80]} isAccent />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const rows: [string, string, string, Phase[]][] = [
        ["Walk backwards", "impossible", "O(n)", ["back"]],
        ["Remove a node you hold", "O(n)", "O(1)", ["hold", "unlink", "removed"]],
        ["Add at the tail", "O(1) with a tail", "O(1)", ["new-node", "append"]],
        ["Pointers per node", "1", "2", ["start", "done"]],
    ];
    return (
        <>
            <SidePanel title="Singly or doubly" isHighlighted={panel === "compare"}>
                {rows.map(([name, singly, doubly, phases]) => (
                    <StatRow
                        key={name}
                        label={name}
                        hint={`singly: ${singly}`}
                        value={doubly}
                        isActive={phases.includes(frame.phase)}
                    />
                ))}
            </SidePanel>
            <SidePanel title="The list" isHighlighted={panel === "list"}>
                <CellRow
                    cells={frame.nodes.map(node => ({
                        key: node.id,
                        label: node.value,
                        state: [
                            node.id === frame.cursor && "hot",
                            node.id === frame.special && "live",
                        ],
                    }))}
                    endLabel="null"
                />
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    back: [1, 2],
    hold: [3],
    unlink: [4, 5],
    removed: [4, 5],
    "new-node": [7],
    append: [8, 9],
    done: [],
};

const DEFAULT_INPUT: Input = { values: [12, 20, 27, 33], remove: 27, append: 40 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "doubly-linked-lists");

export const doublyLinkedLists: Lesson<Input, Frame> = {
    id: "doubly-linked-lists",
    pseudocode: [
        "node = tail",
        "while node: visit node; node = node.prev",
        "remove(node):",
        "    node.prev.next = node.next",
        "    node.next.prev = node.prev",
        "push_back(value):",
        "    fresh = Node(value); fresh.prev = tail",
        "    tail.next = fresh",
        "    tail = fresh",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A pointer each way",
            short: "Two links",
            kind: "concept",
            frame: at(frame => frame.phase === "start"),
            panel: "list",
            body: (
                <p>
                    Each node now stores two addresses: <code>next</code> and <code>prev</code>. The
                    list keeps both ends, <strong>head</strong> and <strong>tail</strong>.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A train where every carriage is coupled to the one in front and the one behind.",
                tone: "idea",
            },
        },
        {
            title: "Walk it backwards",
            short: "Backwards",
            kind: "step",
            badge: "Traverse",
            frame: at(frame => frame.phase === "back" && frame.hops === 2),
            body: (
                <p>
                    Start at the tail and follow <code>prev</code>: 33, 27, 20. A singly linked list
                    cannot do this without starting over from the head each time.
                </p>
            ),
        },
        {
            title: "Holding a node",
            short: "Hold",
            kind: "problem",
            frame: at(frame => frame.phase === "hold"),
            panel: "compare",
            body: (
                <p>
                    Say we hold a pointer to 27 and want it gone. In a singly list we would have to
                    walk from the head to find the node before it. Here, <code>prev</code> tells us
                    straight away.
                </p>
            ),
        },
        {
            title: "Unhook it both sides",
            short: "Remove",
            kind: "step",
            badge: "Remove",
            frame: at(frame => frame.phase === "unlink"),
            body: (
                <p>
                    20's <code>next</code> skips to 33, and 33's <code>prev</code> skips back to 20.
                    Two pointer writes, and 27 is out of the chain.
                </p>
            ),
            note: { label: "COST", text: "O(1), with no searching.", tone: "scale" },
        },
        {
            title: "Add at the tail",
            short: "Append",
            kind: "step",
            badge: "Insert",
            frame: at(frame => frame.phase === "append"),
            body: (
                <p>
                    A new node 40 points back at the old tail, the old tail points forward to it,
                    and <code>tail</code> moves on. Three writes, whatever the length.
                </p>
            ),
        },
        {
            title: "What it costs",
            short: "Trade-off",
            kind: "cost",
            badge: "Trade-off",
            frame: TOUR.length - 1,
            panel: "compare",
            body: (
                <p>
                    Every node carries a second pointer, and every edit must keep both directions
                    right. In return, removing a held node and walking backwards become easy.
                </p>
            ),
            note: {
                label: "RULE OF THUMB",
                text: "Need to remove nodes from the middle or move both ways? Use a doubly linked list.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
