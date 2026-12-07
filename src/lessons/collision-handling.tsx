import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { wordHash } from "../lib/word-hash";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Input = { keys: string[]; size: number; chainLookup: string; openLookup: string };

type Mode = "chain" | "open";

type Phase = "start" | "hash" | "place" | "collide" | "probe" | "look" | "found";

type Frame = {
    mode: Mode;
    /** Each bucket's chain (chaining) or its single key (open addressing, at most one). */
    buckets: string[][];
    phase: Phase;
    key: string | null;
    /** Bucket the key hashed to. */
    home: number | null;
    /** Bucket being looked at now. */
    bucket: number | null;
    /** Position in the chain being compared, for chaining lookups. */
    depth: number | null;
    /** Buckets or chain items looked at by the current operation. */
    steps: number;
};

const GAP = 1.7;
const LAYER = 0.7;

function makeFrames({ keys, size, chainLookup, openLookup }: Input): Frame[] {
    const frames: Frame[] = [];
    let mode: Mode = "chain";
    let buckets: string[][] = Array.from({ length: size }, () => []);
    const add = (
        phase: Phase,
        key: string | null,
        home: number | null,
        bucket: number | null,
        steps = 0,
        depth: number | null = null
    ) =>
        frames.push({
            mode,
            buckets: buckets.map(items => [...items]),
            phase,
            key,
            home,
            bucket,
            depth,
            steps,
        });

    // chaining: every bucket holds a list
    add("start", null, null, null);
    for (const key of keys) {
        const home = wordHash(key, size);
        add("hash", key, home, home);
        const isCollision = buckets[home].length > 0;
        buckets[home].push(key);
        add(isCollision ? "collide" : "place", key, home, home, 1);
    }
    const chainHome = wordHash(chainLookup, size);
    add("hash", chainLookup, chainHome, chainHome);
    for (let depth = 0; depth < buckets[chainHome].length; depth += 1) {
        const isMatch = buckets[chainHome][depth] === chainLookup;
        add(isMatch ? "found" : "look", chainLookup, chainHome, chainHome, depth + 1, depth);
        if (isMatch) break;
    }

    // open addressing: one key per bucket, step right to the next free one
    mode = "open";
    buckets = Array.from({ length: size }, () => []);
    add("start", null, null, null);
    for (const key of keys) {
        const home = wordHash(key, size);
        add("hash", key, home, home);
        let bucket = home;
        let steps = 1;
        while (buckets[bucket].length > 0) {
            add("probe", key, home, bucket, steps);
            bucket = (bucket + 1) % size;
            steps += 1;
        }
        buckets[bucket].push(key);
        add("place", key, home, bucket, steps);
    }
    const openHome = wordHash(openLookup, size);
    add("hash", openLookup, openHome, openHome);
    let bucket = openHome;
    for (let steps = 1; steps <= size && buckets[bucket].length > 0; steps += 1) {
        const isMatch = buckets[bucket][0] === openLookup;
        add(isMatch ? "found" : "look", openLookup, openHome, bucket, steps);
        if (isMatch) break;
        bucket = (bucket + 1) % size;
    }
    return frames;
}

function statusText(input: Input, frame: Frame): string {
    const where = frame.bucket;
    switch (frame.phase) {
        case "hash":
            return `hash(${frame.key}) = ${frame.home}`;
        case "collide":
            return `bucket ${where} is taken: chain ${frame.key}`;
        case "probe":
            return `bucket ${where} is taken: try ${((where ?? 0) + 1) % input.size}`;
        case "place":
            return `${frame.key} goes in bucket ${where}`;
        case "look":
            return `not ${frame.key}: keep looking`;
        case "found":
            return `found ${frame.key} in ${countLabel(frame.steps, "step")}`;
        default:
            return frame.mode === "chain" ? "chaining" : "open addressing";
    }
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const isIncoming = frame.key !== null && frame.phase !== "found" && frame.phase !== "place";
    const isLookup = frame.phase === "look" || frame.phase === "found";
    const top = frame.bucket === null ? 0 : frame.buckets[frame.bucket].length;
    return (
        <Stage
            label={frame.mode === "chain" ? "Chaining" : "Open addressing"}
            caption={`hash = sum of letter codes mod ${input.size}`}
        >
            {frame.buckets.map((_, bucket) => (
                <Block
                    key={`pad-${bucket}`}
                    x={bucket * GAP - 0.15}
                    y={-0.15}
                    w={1.3}
                    d={1.3}
                    h={0.25}
                    tone={frame.bucket === bucket ? "strip" : "dark"}
                    isStatic
                />
            ))}
            {frame.buckets.map((_, bucket) => (
                <FloorText
                    key={`index-${bucket}`}
                    at={[bucket * GAP + 0.5, 1.75, 0]}
                    text={String(bucket)}
                    size={15}
                    isAccent={frame.bucket === bucket}
                />
            ))}
            {frame.buckets.flatMap((items, bucket) =>
                items.map((key, depth) => {
                    let tone: BlockTone = "plain";
                    const isHere = frame.bucket === bucket;
                    if (frame.phase === "place" && frame.key === key) tone = "hot";
                    if ((frame.phase === "collide" || frame.phase === "probe") && isHere)
                        tone = "tint";
                    if (isLookup && isHere && (frame.depth === null || frame.depth === depth))
                        tone = frame.phase === "found" ? "good" : "dark";
                    return (
                        <Block
                            key={`${frame.mode}-${key}`}
                            x={bucket * GAP}
                            y={0}
                            z={0.25 + depth * LAYER}
                            h={LAYER}
                            label={key}
                            labelSize={14}
                            tone={tone}
                        />
                    );
                })
            )}
            {isIncoming && frame.bucket !== null ? (
                <Block
                    key={`incoming-${frame.mode}-${frame.key}`}
                    x={frame.bucket * GAP}
                    y={-2.4}
                    z={0.4}
                    h={LAYER}
                    label={frame.key ?? ""}
                    labelSize={14}
                    tone={isLookup ? "dark" : "hot"}
                />
            ) : null}
            {frame.bucket !== null ? (
                <Tag
                    at={[frame.bucket * GAP + 1, 0.5, 0.25 + Math.max(top, 1) * LAYER]}
                    text={statusText(input, frame)}
                    offset={[80, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const stored = frame.buckets.reduce((sum, items) => sum + items.length, 0);
    const longest = Math.max(...frame.buckets.map(items => items.length));
    return (
        <SidePanel
            title="How full, how far"
            badge={frame.mode === "chain" ? "chaining" : "open addressing"}
            isHighlighted={panel === "stats"}
        >
            <StatRow label="Keys stored" value={`${stored} / ${input.size} buckets`} />
            <StatRow
                label="Load factor"
                hint="keys ÷ buckets"
                value={(stored / input.size).toFixed(2)}
                tickOn={stored}
            />
            <StatRow
                label={frame.mode === "chain" ? "Longest chain" : "Steps this time"}
                value={frame.mode === "chain" ? longest : frame.steps}
                isActive
            />
            <p className="muted" style={{ marginTop: 8 }}>
                {frame.mode === "chain"
                    ? "Chaining: a bucket holds a list of keys."
                    : "Open addressing: one key per bucket, step to the next free one."}
            </p>
        </SidePanel>
    );
}

const DEFAULT_INPUT: Input = {
    keys: ["cat", "dog", "owl", "bee", "fox"],
    size: 7,
    chainLookup: "fox",
    openLookup: "bee",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "collision-handling");

export const collisionHandling: Lesson<Input, Frame> = {
    id: "collision-handling",
    pseudocode: [
        "chaining:",
        "    put(key): append key to bucket[hash(key)]",
        "    get(key): scan the list in bucket[hash(key)]",
        "open addressing:",
        "    put(key):",
        "        b = hash(key)",
        "        while bucket b is taken: b = (b + 1) mod size",
        "        store key in bucket b",
        "    get(key): step from hash(key) until key or an empty bucket",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Two keys, one bucket",
            short: "Collision",
            kind: "problem",
            frame: at(frame => frame.phase === "hash" && frame.key === "bee"),
            body: (
                <p>
                    With 7 buckets, different keys will sooner or later share a hash. bee hashes to
                    6, but dog is already there. That is a <strong>collision</strong>, and the table
                    needs a rule for it.
                </p>
            ),
        },
        {
            title: "Chaining",
            short: "Chaining",
            kind: "step",
            badge: "Fix one",
            frame: at(frame => frame.phase === "collide" && frame.key === "fox"),
            panel: "stats",
            body: (
                <p>
                    <strong>Chaining</strong> lets a bucket hold a list. bee joins dog in bucket 6,
                    and fox joins cat in bucket 4. Nothing ever has to move.
                </p>
            ),
        },
        {
            title: "Looking along a chain",
            short: "Lookup",
            kind: "step",
            badge: "Lookup",
            frame: at(frame => frame.mode === "chain" && frame.phase === "found"),
            body: (
                <p>
                    To find fox, hash it to bucket 4, then compare along that list: cat, then fox.
                    Only one bucket is searched.
                </p>
            ),
            note: {
                label: "COST",
                text: "A lookup costs the length of one chain. Short chains keep it O(1) on average.",
                tone: "scale",
            },
        },
        {
            title: "Open addressing",
            short: "Open addressing",
            kind: "step",
            badge: "Fix two",
            frame: at(frame => frame.phase === "probe" && frame.key === "bee"),
            body: (
                <p>
                    <strong>Open addressing</strong> keeps one key per bucket and no lists. When bee
                    finds bucket 6 taken, it has to look somewhere else in the same array.
                </p>
            ),
        },
        {
            title: "Probe for a free bucket",
            short: "Probe",
            kind: "step",
            badge: "Fix two",
            frame: at(
                frame => frame.mode === "open" && frame.phase === "place" && frame.key === "fox"
            ),
            body: (
                <p>
                    Linear probing steps one bucket right at a time and wraps at the end. bee went
                    from 6 round to 0. fox finds cat in 4 and settles in 5.
                </p>
            ),
        },
        {
            title: "Find it the same way",
            short: "Lookup",
            kind: "step",
            badge: "Lookup",
            frame: TOUR.length - 1,
            panel: "stats",
            body: (
                <p>
                    A lookup repeats the same walk: start at bee's hash, 6, find dog, step to 0 and
                    find bee. Reaching an empty bucket would mean the key is not stored.
                </p>
            ),
            note: {
                label: "RULE OF THUMB",
                text: "Keep the load factor under about 0.7, or the walks and chains grow long.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => {
        if (frame.mode === "chain")
            return frame.phase === "look" || frame.phase === "found" ? [3] : [1, 2];
        if (frame.phase === "probe") return [7];
        if (frame.phase === "place") return [8];
        if (frame.phase === "look" || frame.phase === "found") return [9];
        return frame.phase === "hash" ? [5, 6] : [4];
    },
    Scene,
    Side,
};
