import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";
import { FloorArrow } from "../components/iso/floor-arrow";

type Node = { id: number; value: number };

type Input = { values: number[]; find: number; push: number; remove: number };

type Phase = "start" | "walk" | "found" | "new-node" | "relink-head" | "unlink" | "removed";

type Frame = {
    nodes: Node[];
    phase: Phase;
    cursor: number | null;
    /** Node that is being created or removed. */
    special: number | null;
    hops: number;
};

const SPACING = 2.3;
const NODE_W = 1.2;

function makeFrames({ values, find, push, remove }: Input): Frame[] {
    let nodes: Node[] = values.map((value, index) => ({ id: index + 1, value }));
    const frames: Frame[] = [];
    const add = (phase: Phase, cursor: number | null, special: number | null, hops: number) =>
        frames.push({ nodes: [...nodes], phase, cursor, special, hops });

    add("start", null, null, 0);
    // walk from the head until the value is found
    for (let index = 0; index < nodes.length; index += 1) {
        add(nodes[index].value === find ? "found" : "walk", index, null, index);
        if (nodes[index].value === find) break;
    }
    // insert at the head: make the node, point it at the old head, move head
    const fresh: Node = { id: 100, value: push };
    nodes = [fresh, ...nodes];
    add("new-node", null, fresh.id, 0);
    add("relink-head", 0, fresh.id, 0);
    // delete: the node before it skips over it
    const target = nodes.findIndex(node => node.value === remove);
    add("unlink", target - 1, nodes[target].id, target - 1);
    nodes = nodes.filter((_, index) => index !== target);
    add("removed", null, null, target - 1);
    return frames;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const count = frame.nodes.length;
    const view = viewFor([{ x: -0.6, y: -2.2, z: 0, w: 5 * SPACING + 1, d: 4.4, h: 2.4 }], 50, 30);
    const unlinkIndex = frame.phase === "unlink" ? frame.cursor : null;
    const isNewNode = frame.phase === "new-node";
    const xFor = (index: number) => (isNewNode ? index - 1 : index) * SPACING;

    return (
        <Stage view={view} label="A singly linked list" caption="each node knows only the next one">
            {frame.nodes.map((node, index) => {
                if (index === count - 1) return null;
                const isSkipped = unlinkIndex !== null && index === unlinkIndex + 1;
                const from = isNewNode && index === 0 ? -SPACING + NODE_W : xFor(index) + NODE_W;
                if (unlinkIndex !== null && index === unlinkIndex) {
                    return (
                        <FloorArrow
                            key={`arrow-${node.id}`}
                            from={[from, 0.5, 0]}
                            to={[xFor(index + 2) - 0.05, 0.5, 0]}
                            isActive
                        />
                    );
                }
                return (
                    <FloorArrow
                        key={`arrow-${node.id}`}
                        from={[from, 0.5, 0]}
                        to={[xFor(index + 1) - 0.05, 0.5, 0]}
                        isActive={frame.cursor === index && frame.phase === "walk"}
                        isFaded={isSkipped}
                    />
                );
            })}
            <FloorText at={[xFor(count - 1) + NODE_W + 0.9, 0.5, 0]} text="null" size={13} />
            {frame.nodes.map((node, index) => {
                const isCursor = frame.cursor === index;
                const isSpecial = frame.special === node.id;
                const isLeaving = isSpecial && frame.phase === "unlink";
                let tone: BlockTone = "plain";
                if (isCursor && frame.phase === "walk") tone = "tint";
                if (isCursor && frame.phase === "found") tone = "good";
                if (isSpecial && !isLeaving) tone = "hot";
                if (isLeaving) tone = "faded";
                return (
                    <Block
                        key={node.id}
                        x={xFor(index)}
                        y={isLeaving ? -1.2 : 0}
                        z={isLeaving ? 0.9 : 0}
                        w={NODE_W}
                        d={1}
                        h={0.7}
                        label={node.value}
                        tone={tone}
                        enterDelay={index * 60}
                    />
                );
            })}
            {frame.nodes.length > 0 && !isNewNode ? (
                <Tag at={[xFor(0) + 0.2, 1, 0]} text="head" offset={[-30, 50]} isAccent />
            ) : null}
            {isNewNode ? <Tag at={[xFor(1) + 0.2, 1, 0]} text="head" offset={[-30, 50]} /> : null}
            {frame.cursor !== null && (frame.phase === "walk" || frame.phase === "found") ? (
                <Tag
                    at={[xFor(frame.cursor) + NODE_W, 0.5, 0.7]}
                    text={frame.phase === "found" ? "found" : "current"}
                    offset={[40, -60]}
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
                title="Following the links"
                badge={countLabel(frame.hops, "hop")}
                isHighlighted={panel === "chain"}
            >
                <CellRow
                    cells={frame.nodes.map((node, index) => ({
                        key: node.id,
                        label: node.value,
                        state: [
                            frame.cursor === index && "hot",
                            frame.special === node.id && "live",
                        ],
                    }))}
                    endLabel="null"
                />
            </SidePanel>
            <SidePanel title="What it costs" isHighlighted={panel === "cost"}>
                {[
                    ["Read item k", "walk k links", "O(n)"],
                    ["Add at the head", "two pointer writes", "O(1)"],
                    ["Remove after a node", "one pointer write", "O(1)"],
                ].map(([name, detail, cost]) => (
                    <StatRow key={name} label={name} hint={detail} value={cost} />
                ))}
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    walk: [2, 3, 4],
    found: [3],
    "new-node": [6, 7],
    "relink-head": [8],
    unlink: [10],
    removed: [10],
};

const DEFAULT_INPUT: Input = { values: [3, 8, 5, 9], find: 5, push: 1, remove: 8 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "linked-lists");

export const linkedLists: Lesson<Input, Frame> = {
    id: "linked-lists",
    pseudocode: [
        "node = head",
        "while node is not null:",
        "    if node.value == wanted: return node",
        "    node = node.next",
        "",
        "push_front(value):",
        "    fresh = Node(value); fresh.next = head",
        "    head = fresh",
        "remove_after(prev):",
        "    prev.next = prev.next.next",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Boxes that point onward",
            short: "The chain",
            kind: "concept",
            frame: 0,
            body: (
                <p>
                    Each node holds a value and the address of the next node. The list only keeps
                    hold of the first one, the <strong>head</strong>. The last node points to
                    nothing.
                </p>
            ),
            note: {
                label: "NOTICE",
                text: "The nodes can sit anywhere in memory. The arrows are what hold them in order.",
            },
        },
        {
            title: "No jumping ahead",
            short: "Walk",
            kind: "problem",
            frame: at(frame => frame.phase === "walk" && frame.cursor === 1),
            panel: "chain",
            body: (
                <p>
                    To find <strong>5</strong> there is no index to jump to. Start at the head and
                    follow one arrow at a time.
                </p>
            ),
        },
        {
            title: "Found after two hops",
            short: "Found",
            kind: "step",
            frame: at(frame => frame.phase === "found"),
            body: (
                <p>
                    The third node holds 5. Reaching item k always costs k hops, so reading by
                    position is <strong>O(n)</strong>, unlike an array.
                </p>
            ),
        },
        {
            title: "Add a node at the front",
            short: "New node",
            kind: "step",
            frame: at(frame => frame.phase === "new-node"),
            body: (
                <p>
                    Make a node for <strong>1</strong> and point it at the current head. Nothing
                    else in the list has to move.
                </p>
            ),
        },
        {
            title: "Move the head",
            short: "Relink",
            kind: "step",
            frame: at(frame => frame.phase === "relink-head"),
            body: (
                <p>
                    Point <strong>head</strong> at the new node. Two pointer writes, whatever the
                    length of the list: <strong>O(1)</strong>.
                </p>
            ),
        },
        {
            title: "Remove by skipping",
            short: "Unlink",
            kind: "step",
            frame: at(frame => frame.phase === "unlink"),
            body: (
                <p>
                    To remove <strong>8</strong>, the node before it points past it, straight to 5.
                    Nobody can reach 8 any more, so it is gone.
                </p>
            ),
        },
        {
            title: "Cheap edits, slow lookups",
            short: "Cost",
            kind: "cost",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    Linked lists are good when you add and remove near a node you already hold. They
                    are poor when you need item k quickly.
                </p>
            ),
            note: {
                label: "SCALE",
                text: "Each node also stores a pointer, so a list uses more memory than an array.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
