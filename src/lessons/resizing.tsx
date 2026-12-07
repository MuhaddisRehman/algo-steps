import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { wordHash } from "../lib/word-hash";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Input = { keys: string[]; size: number; maxLoad: number; later: string };

type Phase = "start" | "place" | "collide" | "grow" | "move" | "rehashed";

type Frame = {
    /** The table in use, or the old one while a resize is moving keys out of it. */
    old: string[][];
    /** The bigger table while a resize is filling it. */
    fresh: string[][] | null;
    phase: Phase;
    key: string | null;
    bucket: number | null;
    moves: number;
};

const GAP = 1.6;
const LAYER = 0.7;
const NEW_ROW = 3.6;

function makeFrames({ keys, size, maxLoad, later }: Input): Frame[] {
    const frames: Frame[] = [];
    let old: string[][] = Array.from({ length: size }, () => []);
    let fresh: string[][] | null = null;
    let count = 0;
    let moves = 0;
    const add = (phase: Phase, key: string | null = null, bucket: number | null = null) =>
        frames.push({
            old: old.map(items => [...items]),
            fresh: fresh ? fresh.map(items => [...items]) : null,
            phase,
            key,
            bucket,
            moves,
        });
    const put = (key: string) => {
        const bucket = wordHash(key, old.length);
        const isCollision = old[bucket].length > 0;
        old[bucket].push(key);
        count += 1;
        add(isCollision ? "collide" : "place", key, bucket);
    };

    add("start");
    for (const key of keys) {
        put(key);
        if (count / old.length <= maxLoad) continue;
        const bigger: string[][] = Array.from({ length: old.length * 2 }, () => []);
        fresh = bigger;
        add("grow");
        for (const items of old) {
            while (items.length > 0) {
                const moving = items.shift() as string;
                const bucket = wordHash(moving, bigger.length);
                bigger[bucket].push(moving);
                moves += 1;
                add("move", moving, bucket);
            }
        }
        old = bigger;
        fresh = null;
        add("rehashed");
    }
    put(later);
    return frames;
}

function Pads({ count, y, active }: { count: number; y: number; active: number | null }) {
    return (
        <>
            {Array.from({ length: count }, (_, bucket) => (
                <g key={`pad-${y}-${bucket}`}>
                    <Block
                        x={bucket * GAP - 0.15}
                        y={y - 0.15}
                        w={1.3}
                        d={1.3}
                        h={0.25}
                        tone={active === bucket ? "strip" : "dark"}
                        isStatic
                    />
                    <FloorText
                        at={[bucket * GAP + 0.5, y + 1.75, 0]}
                        text={String(bucket)}
                        size={14}
                        isAccent={active === bucket}
                    />
                </g>
            ))}
        </>
    );
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const isMoving = frame.phase === "move";
    const keyBlocks = (table: string[][], y: number, isTarget: boolean) =>
        table.flatMap((items, bucket) =>
            items.map((key, depth) => {
                let tone: BlockTone = "plain";
                if (key === frame.key && (isTarget || !isMoving)) tone = "hot";
                if (frame.phase === "collide" && frame.bucket === bucket && key !== frame.key)
                    tone = "tint";
                return (
                    <Block
                        key={`key-${key}`}
                        x={bucket * GAP}
                        y={y}
                        z={0.25 + depth * LAYER}
                        h={LAYER}
                        label={key}
                        labelSize={14}
                        tone={tone}
                    />
                );
            })
        );
    const table = frame.fresh ?? frame.old;
    const rowY = frame.fresh ? NEW_ROW : 0;
    const top = frame.bucket === null ? 1 : table[frame.bucket].length;
    let status = `${frame.key} → bucket ${frame.bucket}`;
    if (frame.phase === "collide") status = `${frame.key} collides in bucket ${frame.bucket}`;
    if (frame.phase === "grow") status = `load over ${input.maxLoad}: double to ${table.length}`;
    if (frame.phase === "move")
        status = `rehash ${frame.key}: mod ${table.length} = ${frame.bucket}`;
    if (frame.phase === "rehashed") status = "every key has a new home";
    return (
        <Stage
            label="A hash table that grows"
            caption={`resize when keys ÷ buckets > ${input.maxLoad}`}
        >
            <Pads count={frame.old.length} y={0} active={frame.fresh ? null : frame.bucket} />
            {keyBlocks(frame.old, 0, false)}
            {frame.fresh ? (
                <>
                    <Pads count={frame.fresh.length} y={NEW_ROW} active={frame.bucket} />
                    {keyBlocks(frame.fresh, NEW_ROW, true)}
                </>
            ) : null}
            {frame.phase !== "start" ? (
                <Tag
                    at={[(frame.bucket ?? 0) * GAP + 1, rowY + 0.5, 0.25 + top * LAYER]}
                    text={status}
                    offset={[80, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const count = (table: string[][]) => table.reduce((sum, items) => sum + items.length, 0);
    const stored = count(frame.old) + (frame.fresh ? count(frame.fresh) : 0);
    const buckets = frame.fresh ? frame.fresh.length : frame.old.length;
    const load = stored / buckets;
    return (
        <SidePanel
            title="How full"
            badge={`load ${load.toFixed(2)}`}
            isHighlighted={panel === "load"}
        >
            <StatRow label="Keys" value={stored} />
            <StatRow label="Buckets" value={buckets} tickOn={buckets} />
            <StatRow
                label="Load factor"
                hint={`resize above ${input.maxLoad}`}
                value={load.toFixed(2)}
                isActive={load > input.maxLoad}
            />
            <StatRow
                label="Keys moved"
                hint="by resizing"
                value={frame.moves}
                tickOn={frame.moves}
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    place: [2],
    collide: [2, 3],
    grow: [3, 5],
    move: [6, 7],
    rehashed: [8],
};

const DEFAULT_INPUT: Input = {
    keys: ["cat", "fox", "dog", "bee"],
    size: 4,
    maxLoad: 0.75,
    later: "ant",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "resizing");

export const resizing: Lesson<Input, Frame> = {
    id: "resizing",
    pseudocode: [
        "put(key):",
        "    add key to bucket hash(key) mod size",
        "    if count / size > max_load: resize()",
        "resize():",
        "    bigger = 2 × size empty buckets",
        "    for each key in the old table:",
        "        add key to bucket hash(key) mod (2 × size)",
        "    table = bigger",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A table filling up",
            short: "Filling",
            kind: "problem",
            frame: at(frame => frame.phase === "place" && frame.key === "fox"),
            panel: "load",
            body: (
                <p>
                    A table with 4 buckets holds cat and fox. The <strong>load factor</strong>, keys
                    divided by buckets, is 0.5. Every new key pushes it up.
                </p>
            ),
        },
        {
            title: "Collisions get likelier",
            short: "Crowded",
            kind: "problem",
            frame: at(frame => frame.phase === "collide"),
            body: (
                <p>
                    dog takes bucket 2, then bee lands on cat in bucket 0. With 4 keys in 4 buckets
                    the load is 1.0: most new keys would now collide, and chains grow.
                </p>
            ),
        },
        {
            title: "Move to a bigger table",
            short: "Rehash",
            kind: "step",
            badge: "Rehash",
            frame: at(frame => frame.phase === "move" && frame.key === "fox"),
            body: (
                <p>
                    Make a table twice the size, 8 buckets, and put every key in again. The bucket
                    depends on the size, so each key is <strong>rehashed</strong>: cat stays at 0,
                    bee moves to 4, fox to 5.
                </p>
            ),
        },
        {
            title: "Room again",
            short: "Room",
            kind: "result",
            frame: at(frame => frame.phase === "rehashed"),
            panel: "load",
            body: (
                <p>
                    The old table is dropped. The same 4 keys now sit in 8 buckets, the load is back
                    to 0.5, and cat and bee no longer share a bucket.
                </p>
            ),
        },
        {
            title: "Expensive, but rare",
            short: "Cost",
            kind: "cost",
            frame: TOUR.length - 1,
            body: (
                <p>
                    A resize touches every key, O(n). But the table doubles each time, so the next
                    resize waits until as many keys again have arrived. ant goes straight into
                    bucket 3.
                </p>
            ),
            note: {
                label: "COST",
                text: "Spread over all the inserts, each one costs O(1) on average (amortised).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
