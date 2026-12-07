import type { WorldPoint } from "../lib/iso";
import type { Lesson, SimulationProps } from "./types";
import type { ChainLink, ChainNode } from "../components/iso/node-chain";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeChain } from "../components/iso/node-chain";
import { FloorText } from "../components/iso/floor-text";
import { CHAIN } from "../components/iso/chain-geometry";
import { FloorArrow } from "../components/iso/floor-arrow";

type Input = { capacity: number; keys: string[]; get: string; put: string };

type Phase = "start" | "lookup" | "unhook" | "front" | "full" | "evict" | "done";

type Frame = {
    phase: Phase;
    /** Keys from most recently used (head) to least recently used (tail). */
    order: string[];
    /** Keys the hash map holds, each pointing at its node. */
    mapped: string[];
    focus: string | null;
    /** Node lifted out of the list, or a new node not yet linked in. */
    detached: string | null;
    evicted: string | null;
};

const LANE = 0.2;
const MAP_Y = -3.2;
const LIFT_Y = -1.6;

function makeFrames({ capacity, keys, get, put }: Input): Frame[] {
    let order = [...keys];
    const mapped = new Set(keys);
    const frames: Frame[] = [];
    const add = (
        phase: Phase,
        focus: string | null = null,
        detached: string | null = null,
        evicted: string | null = null
    ) =>
        frames.push({
            phase,
            order: [...order],
            mapped: [...mapped].sort(),
            focus,
            detached,
            evicted,
        });

    add("start");
    // get: the map finds the node, then the node moves to the front
    if (mapped.has(get)) {
        add("lookup", get);
        add("unhook", get, get);
        order = [get, ...order.filter(key => key !== get)];
        add("front", get);
    }
    // put: a full cache drops its tail, the least recently used key
    if (order.length === capacity) {
        const oldest = order[order.length - 1];
        add("full", put, put, oldest);
        order.pop();
        mapped.delete(oldest);
        order.unshift(put);
        mapped.add(put);
        add("evict", put, null, oldest);
    }
    add("done");
    return frames;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const { phase, detached } = frame;
    const linked = frame.order.filter(key => key !== detached);
    const xOf = (key: string) => {
        const index = frame.order.indexOf(key);
        return (index === -1 ? -1 : index) * CHAIN.gap;
    };
    const nodes: ChainNode[] = frame.order.map(key => {
        let tone: ChainNode["tone"] = "plain";
        if (key === frame.focus) tone = "hot";
        if (key === frame.evicted) tone = "faded";
        return {
            id: key,
            label: key,
            x: xOf(key),
            y: key === detached ? LIFT_Y : 0,
            z: key === detached ? 0.5 : 0,
            tone,
        };
    });
    if (phase === "full" && detached)
        nodes.push({
            id: detached,
            label: detached,
            x: -CHAIN.gap,
            y: LIFT_Y,
            z: 0.5,
            tone: "hot",
        });
    const links: ChainLink[] = [];
    linked.forEach((key, index) => {
        const next = linked[index + 1];
        const isBypass =
            phase === "unhook" &&
            next !== undefined &&
            frame.order.indexOf(next) - frame.order.indexOf(key) === 2;
        const isNewLink = ((phase === "front" || phase === "evict") && index === 0) || isBypass;
        links.push({ from: key, to: next ?? null, lane: LANE, isActive: isNewLink });
        if (next) links.push({ from: next, to: key, lane: LANE, isActive: isNewLink });
    });
    if (linked.length) links.push({ from: linked[0], to: null, lane: -LANE, nullSide: "left" });
    const mapX = (index: number) => index * 1.3;
    const top = (key: string): WorldPoint => [
        xOf(key) + CHAIN.width / 2,
        (key === detached ? LIFT_Y : 0) + 0.5,
        CHAIN.height,
    ];
    const lookupIndex = frame.focus === null ? -1 : frame.mapped.indexOf(frame.focus);

    return (
        <Stage
            label="An LRU cache: a hash map and a doubly linked list"
            caption="most recent at the head, oldest at the tail"
        >
            {frame.mapped.map((key, index) => (
                <Block
                    key={`map-${key}`}
                    x={mapX(index)}
                    y={MAP_Y}
                    w={1}
                    d={0.8}
                    h={0.3}
                    label={key}
                    labelSize={14}
                    tone={key === frame.focus && phase === "lookup" ? "hot" : "tint"}
                />
            ))}
            <FloorText at={[-1.5, MAP_Y + 0.4, 0]} text="hash map" size={13} />
            {phase === "lookup" && lookupIndex >= 0 && frame.focus ? (
                <FloorArrow
                    from={[mapX(lookupIndex) + 0.5, MAP_Y + 0.9, 0]}
                    to={[xOf(frame.focus) + 0.6, -0.1, 0]}
                    isActive
                />
            ) : null}
            <NodeChain nodes={nodes} links={links} />
            <FloorText at={[-1.8, 2.2, 0]} text="DOUBLY LINKED LIST" size={13} />
            {linked.length ? <Tag at={top(linked[0])} text="head" offset={[-40, 60]} /> : null}
            {linked.length ? (
                <Tag at={top(linked[linked.length - 1])} text="tail" offset={[40, 60]} />
            ) : null}
            {phase === "full" && frame.evicted ? (
                <Tag at={top(frame.evicted)} text="oldest: evict" offset={[50, -60]} isAccent />
            ) : null}
            {phase === "lookup" && frame.focus ? (
                <Tag
                    at={top(frame.focus)}
                    text={`get ${frame.focus}`}
                    offset={[40, -70]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel title="The cache" isHighlighted={panel === "cache"}>
            <StatRow
                label="Keys stored"
                value={`${frame.mapped.length} / ${input.capacity}`}
                isActive={frame.phase === "full"}
            />
            <p className="muted">Most recent → least recent</p>
            <CellRow
                cells={frame.order.map(key => ({
                    key,
                    label: key,
                    state: [key === frame.focus && "hot", key === frame.evicted && "dead"],
                }))}
            />
            <p className="muted">Hash map keys</p>
            <CellRow
                cells={frame.mapped.map(key => ({
                    key,
                    label: key,
                    state: key === frame.focus ? "live" : null,
                }))}
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    lookup: [1, 2],
    unhook: [3],
    front: [4],
    full: [6, 7],
    evict: [7, 8],
    done: [],
};

const DEFAULT_INPUT: Input = { capacity: 4, keys: ["A", "B", "C", "D"], get: "C", put: "E" };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "lru-cache");

export const lruCache: Lesson<Input, Frame> = {
    id: "lru-cache",
    pseudocode: [
        "get(key):",
        "    node = map[key]",
        "    unhook node from the list",
        "    insert node at the head; return node.value",
        "put(key, value):",
        "    if the cache is full:",
        "        remove the tail node and its map entry",
        "    insert a new node at the head; map[key] = node",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A cache with a limit",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.phase === "start"),
            panel: "cache",
            body: (
                <p>
                    A cache keeps at most 4 items. When it is full and something new arrives, it
                    forgets the item used <strong>least recently</strong>. Both get and put should
                    be O(1).
                </p>
            ),
        },
        {
            title: "Find it at once",
            short: "Lookup",
            kind: "step",
            badge: "Get",
            frame: at(frame => frame.phase === "lookup"),
            body: (
                <p>
                    <code>get(C)</code>: the hash map stores, for every key, a pointer to its node
                    in the list. One lookup lands on C, with no walking.
                </p>
            ),
        },
        {
            title: "Unhook it",
            short: "Unhook",
            kind: "step",
            badge: "Get",
            frame: at(frame => frame.phase === "unhook"),
            body: (
                <p>
                    C was just used, so it must move to the front. Because the list is doubly
                    linked, B and D can be joined round C in two pointer writes.
                </p>
            ),
        },
        {
            title: "To the front",
            short: "Front",
            kind: "step",
            badge: "Get",
            frame: at(frame => frame.phase === "front"),
            body: (
                <p>
                    Link C in at the head. The list always runs from most recently used at the head
                    to least recently used at the tail.
                </p>
            ),
        },
        {
            title: "Full: evict the oldest",
            short: "Evict",
            kind: "step",
            badge: "Put",
            frame: at(frame => frame.phase === "evict"),
            body: (
                <p>
                    <code>put(E)</code> on a full cache. The tail, D, is the least recently used, so
                    it is unlinked and its map entry deleted. E goes in at the head.
                </p>
            ),
        },
        {
            title: "Two structures, one job",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    The hash map finds any node in one step. The doubly linked list keeps the usage
                    order and lets any node move or leave in one step.
                </p>
            ),
            note: {
                label: "COST",
                text: "get and put are both O(1), using O(capacity) memory.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
