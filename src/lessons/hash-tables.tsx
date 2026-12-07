import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Input = { keys: number[]; lookups: number[]; buckets: number };

type Phase = "start" | "hash" | "place" | "collide" | "probe" | "found" | "missing";

type Frame = {
    table: number[][];
    phase: Phase;
    key: number | null;
    bucket: number | null;
    /** Position inside the bucket being compared during a lookup. */
    probe: number | null;
    comparisons: number;
};

const GAP = 1.7;
const CUBE = 1;
const LAYER = 0.75;

function makeFrames({ keys, lookups, buckets }: Input): Frame[] {
    const table: number[][] = Array.from({ length: buckets }, () => []);
    const frames: Frame[] = [];
    const add = (
        phase: Phase,
        key: number | null,
        bucket: number | null,
        probe: number | null = null,
        comparisons = 0
    ) =>
        frames.push({
            table: table.map(chain => [...chain]),
            phase,
            key,
            bucket,
            probe,
            comparisons,
        });

    add("start", null, null);
    for (const key of keys) {
        const bucket = key % buckets;
        add("hash", key, bucket);
        const isCollision = table[bucket].length > 0;
        table[bucket].push(key);
        add(isCollision ? "collide" : "place", key, bucket);
    }
    for (const lookup of lookups) {
        const bucket = lookup % buckets;
        add("hash", lookup, bucket);
        let isFound = false;
        for (let index = 0; index < table[bucket].length && !isFound; index += 1) {
            isFound = table[bucket][index] === lookup;
            add(isFound ? "found" : "probe", lookup, bucket, index, index + 1);
        }
        if (!isFound) add("missing", lookup, bucket, null, table[bucket].length);
    }
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const isIncoming = frame.phase === "hash" || frame.phase === "missing";
    return (
        <Stage label="Keys placed into buckets" caption={`bucket = key mod ${input.buckets}`}>
            {frame.table.map((_, bucket) => (
                <Block
                    key={`pad-${bucket}`}
                    x={bucket * GAP - 0.15}
                    y={-0.15}
                    w={CUBE + 0.3}
                    d={CUBE + 0.3}
                    h={0.25}
                    tone={frame.bucket === bucket ? "strip" : "dark"}
                    isStatic
                />
            ))}
            {frame.table.map((_, bucket) => (
                <FloorText
                    key={`index-${bucket}`}
                    at={[bucket * GAP + CUBE / 2, CUBE + 0.75, 0]}
                    text={String(bucket)}
                    size={15}
                    isAccent={frame.bucket === bucket}
                />
            ))}
            {frame.table.flatMap((chain, bucket) =>
                chain.map((key, depth) => {
                    let tone: BlockTone = "plain";
                    const isProbe = frame.bucket === bucket && frame.probe === depth;
                    if (frame.key === key && frame.phase !== "probe") tone = "hot";
                    if (frame.phase === "collide" && frame.bucket === bucket && frame.key !== key)
                        tone = "tint";
                    if (isProbe) tone = frame.phase === "found" ? "good" : "tint";
                    return (
                        <Block
                            key={`key-${key}`}
                            x={bucket * GAP}
                            y={0}
                            z={0.25 + depth * LAYER}
                            w={CUBE}
                            d={CUBE}
                            h={LAYER}
                            label={key}
                            tone={tone}
                        />
                    );
                })
            )}
            {isIncoming && frame.key !== null && frame.bucket !== null ? (
                <>
                    <Block
                        key={`incoming-${frame.key}`}
                        x={frame.bucket * GAP}
                        y={-2.4}
                        z={0.4}
                        w={CUBE}
                        d={CUBE}
                        h={LAYER}
                        label={frame.key}
                        tone="hot"
                    />
                    <Tag
                        at={[frame.bucket * GAP + CUBE, -1.9, 0.9]}
                        text={
                            frame.phase === "missing"
                                ? `bucket ${frame.bucket} has no ${frame.key}: missing`
                                : `${frame.key} mod ${input.buckets} = ${frame.bucket}`
                        }
                        offset={[70, -50]}
                        isAccent
                    />
                </>
            ) : null}
            {frame.phase === "collide" && frame.bucket !== null ? (
                <Tag
                    at={[
                        frame.bucket * GAP + CUBE,
                        0.5,
                        0.25 + frame.table[frame.bucket].length * LAYER,
                    ]}
                    text="collision: chain it"
                    offset={[70, -50]}
                    isAccent
                />
            ) : null}
            {frame.phase === "found" && frame.bucket !== null && frame.probe !== null ? (
                <Tag
                    at={[frame.bucket * GAP + CUBE, 0.5, 0.25 + (frame.probe + 0.5) * LAYER]}
                    text={`found ${frame.key}`}
                    offset={[70, -50]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const stored = frame.table.reduce((sum, chain) => sum + chain.length, 0);
    return (
        <>
            <SidePanel
                title="Buckets"
                badge={`load ${(stored / input.buckets).toFixed(1)}`}
                isHighlighted={panel === "buckets"}
            >
                {frame.table.map((chain, bucket) => (
                    <StatRow
                        key={bucket}
                        label={`bucket ${bucket}`}
                        value={chain.join(" → ") || "–"}
                        isActive={frame.bucket === bucket}
                    />
                ))}
            </SidePanel>
            <SidePanel
                title="Finding a key"
                badge={countLabel(frame.comparisons, "compare")}
                isHighlighted={panel === "cost"}
            >
                <StatRow label="Hash table" hint="short chains" value="O(1)" />
                <StatRow label="Unsorted list" hint="scan everything" value="O(n)" />
                <StatRow label="Worst case" hint="every key in one bucket" value="O(n)" />
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    hash: [3],
    place: [4],
    collide: [4],
    probe: [7, 8],
    found: [8],
    missing: [6, 9],
};

const DEFAULT_INPUT: Input = { keys: [12, 9, 20, 17, 3], lookups: [17, 11], buckets: 5 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "hash-tables");

export const hashTables: Lesson<Input, Frame> = {
    id: "hash-tables",
    pseudocode: [
        "table = [[] for each bucket]",
        "put(key):",
        "    bucket = hash(key) mod size",
        "    table[bucket].append(key)",
        "get(key):",
        "    bucket = hash(key) mod size",
        "    for item in table[bucket]:",
        "        if item == key: return item",
        "    return missing",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Find without searching",
            short: "Buckets",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Five empty buckets. Instead of searching for a key, we want to compute where it
                    lives and go straight there.
                </p>
            ),
        },
        {
            title: "Turn the key into a number",
            short: "Hash",
            kind: "concept",
            badge: "Hash",
            frame: at(frame => frame.phase === "hash"),
            body: (
                <p>
                    A hash function turns a key into a bucket number. Here it is simply{" "}
                    <strong>key mod 5</strong>: 12 goes to bucket 2.
                </p>
            ),
            note: {
                label: "THE ONE RULE",
                text: "The same key must always give the same bucket. That is what makes lookups work.",
            },
        },
        {
            title: "Store it there",
            short: "Insert",
            kind: "step",
            badge: "Put",
            frame: at(frame => frame.phase === "place" && frame.key === 20),
            panel: "buckets",
            body: (
                <p>
                    9 lands in bucket 4 and 20 in bucket 0. Each insert is one hash and one write.
                </p>
            ),
        },
        {
            title: "More keys",
            short: "More keys",
            kind: "step",
            badge: "Put",
            frame: at(frame => frame.phase === "collide"),
            body: (
                <p>
                    17 mod 5 is also 2. Bucket 2 already holds 12, so 17 is stacked on top of it.
                    Two keys in one bucket is a <strong>collision</strong>; the next lesson deals
                    with it.
                </p>
            ),
        },
        {
            title: "Look one up",
            short: "Lookup",
            kind: "step",
            badge: "Lookup",
            frame: at(frame => frame.phase === "found"),
            panel: "cost",
            body: (
                <p>
                    To find 17, hash it to bucket 2 and look only there. 12 is not a match, 17 is.
                    The other buckets are never touched.
                </p>
            ),
            note: {
                label: "COST",
                text: "With short buckets a lookup is O(1) on average, however many keys are stored.",
                tone: "scale",
            },
        },
        {
            title: "A miss is just as quick",
            short: "Miss",
            kind: "step",
            badge: "Lookup",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Is 11 stored? 11 mod 5 = 1, and bucket 1 is empty, so the answer is no straight
                    away. A list would have had to check every key to say no.
                </p>
            ),
            note: {
                label: "NEXT",
                text: "Collisions make buckets longer. Collision handling and resizing keep them short.",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
