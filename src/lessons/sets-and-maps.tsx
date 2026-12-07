import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { wordHash } from "../lib/word-hash";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Input = {
    members: string[];
    questions: string[];
    /** Keys added again after the questions, to show that a set ignores them. */
    repeats: string[];
    words: string[];
    size: number;
};

type Mode = "set" | "map";

type Phase = "start" | "add" | "has" | "missing" | "duplicate" | "insert" | "update";

type Entry = { key: string; count: number };

type Frame = {
    mode: Mode;
    buckets: Entry[][];
    phase: Phase;
    key: string | null;
    bucket: number | null;
};

const GAP = 1.7;
const LAYER = 0.7;

function makeFrames({ members, questions, repeats, words, size }: Input): Frame[] {
    const frames: Frame[] = [];
    let mode: Mode = "set";
    let buckets: Entry[][] = Array.from({ length: size }, () => []);
    const add = (phase: Phase, key: string | null = null, bucket: number | null = null) =>
        frames.push({
            mode,
            buckets: buckets.map(items => items.map(entry => ({ ...entry }))),
            phase,
            key,
            bucket,
        });
    const find = (key: string, bucket: number) => buckets[bucket].find(entry => entry.key === key);

    add("start");
    // a set: keys only, each at most once
    const addToSet = (key: string) => {
        const bucket = wordHash(key, size);
        if (find(key, bucket)) {
            add("duplicate", key, bucket);
            return;
        }
        buckets[bucket].push({ key, count: 1 });
        add("add", key, bucket);
    };
    members.forEach(addToSet);
    for (const key of questions) {
        const bucket = wordHash(key, size);
        add(find(key, bucket) ? "has" : "missing", key, bucket);
    }
    repeats.forEach(addToSet);

    // a map: each key carries a value, here how often the word was seen
    mode = "map";
    buckets = Array.from({ length: size }, () => []);
    add("start");
    for (const key of words) {
        const bucket = wordHash(key, size);
        const entry = find(key, bucket);
        if (entry) {
            entry.count += 1;
            add("update", key, bucket);
        } else {
            buckets[bucket].push({ key, count: 1 });
            add("insert", key, bucket);
        }
    }
    return frames;
}

function statusText(frame: Frame): string {
    const where = `bucket ${frame.bucket}`;
    const value = frame.buckets[frame.bucket ?? 0]?.find(entry => entry.key === frame.key)?.count;
    switch (frame.phase) {
        case "add":
            return `add ${frame.key} → ${where}`;
        case "has":
            return `${frame.key}? yes, in ${where}`;
        case "missing":
            return `${frame.key}? no, not in ${where}`;
        case "duplicate":
            return `${frame.key} is already in: no change`;
        case "insert":
            return `${frame.key} is new: ${frame.key} = 1`;
        case "update":
            return `${frame.key} seen again: ${frame.key} = ${value}`;
        default:
            return frame.mode === "set" ? "an empty set" : "an empty map";
    }
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const isQuestion =
        frame.phase === "has" || frame.phase === "missing" || frame.phase === "duplicate";
    const top = frame.bucket === null ? 1 : Math.max(frame.buckets[frame.bucket].length, 1);
    return (
        <Stage
            label={frame.mode === "set" ? "A hash set" : "A hash map"}
            caption={frame.mode === "set" ? "keys only" : "key → value"}
        >
            {Array.from({ length: input.size }, (_, bucket) => (
                <g key={`pad-${bucket}`}>
                    <Block
                        x={bucket * GAP - 0.15}
                        y={-0.15}
                        w={1.3}
                        d={1.3}
                        h={0.25}
                        tone={frame.bucket === bucket ? "strip" : "dark"}
                        isStatic
                    />
                    <FloorText
                        at={[bucket * GAP + 0.5, 1.75, 0]}
                        text={String(bucket)}
                        size={15}
                        isAccent={frame.bucket === bucket}
                    />
                </g>
            ))}
            {frame.buckets.flatMap((items, bucket) =>
                items.map((entry, depth) => {
                    let tone: BlockTone = "plain";
                    if (entry.key === frame.key) tone = isQuestion ? "good" : "hot";
                    return (
                        <Block
                            key={`${frame.mode}-${entry.key}`}
                            x={bucket * GAP}
                            y={0}
                            z={0.25 + depth * LAYER}
                            h={LAYER}
                            label={frame.mode === "map" ? `${entry.key} ${entry.count}` : entry.key}
                            labelSize={frame.mode === "map" ? 12 : 14}
                            tone={tone}
                        />
                    );
                })
            )}
            {isQuestion && frame.bucket !== null ? (
                <Block
                    key={`question-${frame.key}`}
                    x={frame.bucket * GAP}
                    y={-2.4}
                    z={0.4}
                    h={LAYER}
                    label={`${frame.key}?`}
                    labelSize={14}
                    tone="dark"
                />
            ) : null}
            {frame.bucket !== null ? (
                <Tag
                    at={[frame.bucket * GAP + 1, 0.5, 0.25 + top * LAYER]}
                    text={statusText(frame)}
                    offset={[80, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const entries = frame.buckets.flat();
    return (
        <SidePanel
            title="What is stored"
            badge={`size ${entries.length}`}
            isHighlighted={panel === "stored"}
        >
            <CellRow
                label={frame.mode === "set" ? "Set" : "Map"}
                cells={entries.map(entry => ({
                    key: entry.key,
                    label: frame.mode === "map" ? `${entry.key}: ${entry.count}` : entry.key,
                    state: entry.key === frame.key ? "hot" : "live",
                }))}
                emptyLabel="empty"
            />
            <StatRow
                label="add / has"
                hint="one bucket"
                value="O(1)"
                isActive={frame.mode === "set"}
            />
            <StatRow
                label="put / get"
                hint="one bucket"
                value="O(1)"
                isActive={frame.mode === "map"}
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    add: [2],
    duplicate: [2],
    has: [3],
    missing: [3],
    insert: [5, 8, 9],
    update: [6, 8, 9],
};

const DEFAULT_INPUT: Input = {
    members: ["cat", "dog", "owl", "ant"],
    questions: ["dog", "bee"],
    repeats: ["dog"],
    words: ["cat", "dog", "cat", "owl", "dog", "cat"],
    size: 7,
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "sets-and-maps");

export const setsAndMaps: Lesson<Input, Frame> = {
    id: "sets-and-maps",
    pseudocode: [
        "set:",
        "    add(key): if key is not in bucket[hash(key)]: store it",
        "    has(key): look only in bucket[hash(key)]",
        "map:",
        "    put(key, value): store or replace the pair in its bucket",
        "    get(key): the value stored next to key",
        "count(words):",
        "    for w in words:",
        "        counts[w] = counts.get(w, 0) + 1",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A set",
            short: "Set",
            kind: "concept",
            frame: at(frame => frame.phase === "add" && frame.key === "ant"),
            panel: "stored",
            body: (
                <p>
                    A <strong>set</strong> is a hash table that stores keys and nothing else. cat,
                    dog, owl and ant are each hashed into a bucket. Order does not matter, only
                    whether a key is there.
                </p>
            ),
        },
        {
            title: "Is it in?",
            short: "Has",
            kind: "step",
            badge: "Set",
            frame: at(frame => frame.phase === "has"),
            body: (
                <p>
                    <code>has(dog)</code> hashes dog to bucket 6 and looks only there: yes. Asking
                    about bee also goes to bucket 6, finds only dog, and says no.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(1) on average, against O(n) for searching a list.",
                tone: "scale",
            },
        },
        {
            title: "No duplicates",
            short: "Duplicate",
            kind: "step",
            badge: "Set",
            frame: at(frame => frame.phase === "duplicate"),
            body: (
                <p>
                    Adding dog a second time finds it already in bucket 6, so nothing changes. A set
                    holds each key at most once, which makes it the quick way to remove duplicates.
                </p>
            ),
        },
        {
            title: "A map",
            short: "Map",
            kind: "concept",
            frame: at(frame => frame.phase === "insert" && frame.key === "dog"),
            panel: "stored",
            body: (
                <p>
                    A <strong>map</strong> (or dictionary) stores a value next to each key. The key
                    still picks the bucket; the value just rides along. Here the value counts how
                    often each word has been seen.
                </p>
            ),
        },
        {
            title: "Update a value",
            short: "Update",
            kind: "step",
            badge: "Map",
            frame: at(frame => frame.phase === "update"),
            body: (
                <p>
                    cat comes up again. Its bucket already holds cat, so only the value changes,
                    from 1 to 2. No new entry is made.
                </p>
            ),
        },
        {
            title: "Count anything",
            short: "Counting",
            kind: "result",
            badge: "Pattern",
            frame: TOUR.length - 1,
            body: (
                <p>
                    After six words the map holds cat 3, dog 2, owl 1. One pass, O(1) per word.
                    Counting with a map is one of the most useful patterns in programming.
                </p>
            ),
            note: {
                label: "RULE OF THUMB",
                text: "Need “have I seen this?”, use a set. Need “what do I know about this?”, use a map.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
