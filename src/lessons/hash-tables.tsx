import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";
import { ChartIcon, LayersIcon } from "../components/icons";

type Input = { keys: number[]; lookup: number; buckets: number };

type Phase = "start" | "hash" | "place" | "collide" | "probe" | "found";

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

function makeFrames({ keys, lookup, buckets }: Input): Frame[] {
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
    const bucket = lookup % buckets;
    add("hash", lookup, bucket);
    for (let index = 0; index < table[bucket].length; index += 1) {
        const isMatch = table[bucket][index] === lookup;
        add(isMatch ? "found" : "probe", lookup, bucket, index, index + 1);
        if (isMatch) break;
    }
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const view = viewFor(
        [{ x: -0.4, y: -2.6, z: 0, w: input.buckets * GAP + 0.4, d: 4.4, h: 3.6 }],
        50,
        30
    );
    const isIncoming = frame.phase === "hash";
    return (
        <Stage
            view={view}
            label="Keys placed into buckets"
            caption={`bucket = key mod ${input.buckets}`}
        >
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
                        text={`${frame.key} mod ${input.buckets} = ${frame.bucket}`}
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
                icon={<LayersIcon size={15} />}
                isHighlighted={panel === "buckets"}
            >
                {frame.table.map((chain, bucket) => (
                    <div
                        key={bucket}
                        className={`stat-row${frame.bucket === bucket ? " is-active" : ""}`}
                    >
                        <span>bucket {bucket}</span>
                        <span className="stat-value">{chain.join(" → ") || "–"}</span>
                    </div>
                ))}
            </SidePanel>
            <SidePanel
                title="Lookup cost"
                badge={`${frame.comparisons} ${frame.comparisons === 1 ? "compare" : "compares"}`}
                icon={<ChartIcon size={15} />}
                isHighlighted={panel === "cost"}
            >
                <div className="stat-row">
                    <span>
                        Hash table<small>short chains</small>
                    </span>
                    <span className="stat-value">O(1)</span>
                </div>
                <div className="stat-row">
                    <span>
                        Unsorted list<small>scan everything</small>
                    </span>
                    <span className="stat-value">O(n)</span>
                </div>
                <div className="stat-row">
                    <span>
                        Worst case<small>every key in one bucket</small>
                    </span>
                    <span className="stat-value">O(n)</span>
                </div>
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
};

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
    input: { keys: [12, 9, 20, 17, 3], lookup: 17, buckets: 5 },
    makeFrames,
    steps: [
        {
            title: "Skip the search entirely",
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
            title: "Hash the key",
            short: "Hash",
            kind: "concept",
            frame: 1,
            body: (
                <p>
                    A hash function turns a key into a bucket number. Here it is simply{" "}
                    <strong>key mod 5</strong>: 12 goes to bucket 2.
                </p>
            ),
            note: {
                label: "NOTICE",
                text: "The same key always gives the same bucket. That is what makes lookups work.",
            },
        },
        {
            title: "Fill the table",
            short: "Insert",
            kind: "step",
            frame: 6,
            panel: "buckets",
            body: (
                <p>
                    9 lands in bucket 4 and 20 in bucket 0. Each insert is one hash and one write.
                </p>
            ),
        },
        {
            title: "Two keys, one bucket",
            short: "Collision",
            kind: "warning",
            frame: 8,
            body: (
                <p>
                    17 mod 5 is also 2. Bucket 2 already holds 12, so 17 is chained on top of it.
                    This is called a <strong>collision</strong>.
                </p>
            ),
        },
        {
            title: "Look up 17",
            short: "Lookup",
            kind: "step",
            frame: 12,
            body: (
                <p>
                    Hash 17 to bucket 2 and only look there. The first item is 12, not a match, so
                    move up the chain.
                </p>
            ),
        },
        {
            title: "Found in two compares",
            short: "Found",
            kind: "result",
            frame: 13,
            panel: "cost",
            body: (
                <p>
                    The other buckets were never touched. With short chains, a lookup costs about
                    the same however many keys are stored: <strong>O(1)</strong> on average.
                </p>
            ),
            note: {
                label: "SCALE",
                text: "If chains grow long, the table is resized so the load stays low.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
