import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { Shelf } from "../components/iso/shelf";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { small: number[]; large: number[]; buckets: number };

type Item = { id: string; value: number };

type Pass = "count" | "ones" | "tens";

type Phase = "start" | "drop" | "dropped" | "collect" | "collected";

type Frame = {
    row: (Item | null)[];
    buckets: Item[][];
    pass: Pass;
    phase: Phase;
    /** Id of the item that just moved. */
    moved: string | null;
    moves: number;
};

const GAP = 1.3;
const BUCKET_Y = -3.4;
const STACK_HEIGHT = 0.55;

function keyOf(value: number, pass: Pass): number {
    if (pass === "ones") return value % 10;
    if (pass === "tens") return Math.floor(value / 10) % 10;
    return value;
}

function makeFrames({ small, large, buckets: bucketCount }: Input): Frame[] {
    const frames: Frame[] = [];
    let row: (Item | null)[] = [];
    let buckets: Item[][] = [];
    let pass: Pass = "count";
    let moves = 0;
    const push = (phase: Phase, moved: string | null = null) =>
        frames.push({
            row: [...row],
            buckets: buckets.map(bucket => [...bucket]),
            pass,
            phase,
            moved,
            moves,
        });

    const runPass = () => {
        buckets = Array.from({ length: bucketCount }, () => []);
        row.forEach((item, index) => {
            if (!item) return;
            buckets[keyOf(item.value, pass)].push(item);
            row[index] = null;
            moves += 1;
            push("drop", item.id);
        });
        push("dropped");
        let next = 0;
        for (const bucket of buckets) {
            while (bucket.length > 0) {
                const item = bucket.shift() as Item;
                row[next] = item;
                next += 1;
                moves += 1;
                push("collect", item.id);
            }
        }
        push("collected");
    };

    row = small.map((value, index) => ({ id: `small-${index}`, value }));
    buckets = Array.from({ length: bucketCount }, () => []);
    push("start");
    runPass();

    row = large.map((value, index) => ({ id: `large-${index}`, value }));
    buckets = Array.from({ length: bucketCount }, () => []);
    pass = "ones";
    moves = 0;
    push("start");
    runPass();
    pass = "tens";
    runPass();
    return frames;
}

function keyName(pass: Pass): string {
    return { count: "value", ones: "last digit", tens: "first digit" }[pass];
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const count = frame.row.length;
    const bucketX = (bucket: number) => bucket * GAP;
    const rowIndex = frame.row.findIndex(item => item?.id === frame.moved);
    const bucketIndex = frame.buckets.findIndex(bucket =>
        bucket.some(item => item.id === frame.moved)
    );
    const level =
        bucketIndex >= 0
            ? frame.buckets[bucketIndex].findIndex(item => item.id === frame.moved)
            : -1;
    const movedItem =
        rowIndex >= 0 ? frame.row[rowIndex] : (frame.buckets[bucketIndex]?.[level] ?? null);
    const isDone = frame.phase === "collected";

    return (
        <Stage
            label={frame.pass === "count" ? "Counting sort" : "Radix sort"}
            caption={`bucket by ${keyName(frame.pass)}`}
        >
            <Shelf count={count} gap={GAP} range={null} />
            {frame.buckets.map((_, bucket) => (
                <g key={`bucket-${bucket}`}>
                    <Block
                        x={bucketX(bucket) - 0.1}
                        y={BUCKET_Y - 0.1}
                        w={1.2}
                        d={1.2}
                        h={0.1}
                        tone="ghost"
                        isStatic
                    />
                    <FloorText
                        at={[bucketX(bucket) + 0.5, BUCKET_Y + 1.6, 0]}
                        text={String(bucket)}
                        size={15}
                        isAccent={bucketIndex === bucket}
                    />
                </g>
            ))}
            <FloorText at={[-1.4, BUCKET_Y + 0.5, 0]} text="buckets" size={13} />
            {frame.buckets.flatMap((bucket, index) =>
                bucket.map((item, level) => (
                    <Block
                        key={item.id}
                        x={bucketX(index)}
                        y={BUCKET_Y}
                        z={0.1 + level * STACK_HEIGHT}
                        h={STACK_HEIGHT}
                        label={item.value}
                        labelSize={15}
                        tone={item.id === frame.moved ? "hot" : "tint"}
                    />
                ))
            )}
            {frame.row.map((item, index) =>
                item ? (
                    <Block
                        key={item.id}
                        x={index * GAP}
                        y={0}
                        z={SHELF.height}
                        h={0.8}
                        label={item.value}
                        tone={item.id === frame.moved ? "hot" : isDone ? "good" : "plain"}
                    />
                ) : null
            )}
            {movedItem ? (
                <Tag
                    at={
                        rowIndex >= 0
                            ? [rowIndex * GAP + 0.5, 0.5, SHELF.height + 0.8]
                            : [
                                  bucketX(bucketIndex) + 0.5,
                                  BUCKET_Y + 0.5,
                                  0.1 + (level + 1) * STACK_HEIGHT,
                              ]
                    }
                    text={
                        rowIndex >= 0
                            ? `${movedItem.value} back in line`
                            : `${keyName(frame.pass)} ${bucketIndex} → bucket ${bucketIndex}`
                    }
                    offset={[50, -55]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const tone = (item: Item | null): CellState | null => {
        if (!item) return "dead";
        if (item.id === frame.moved) return "hot";
        return frame.phase === "collected" ? "good" : null;
    };
    return (
        <SidePanel
            title="The work"
            badge={frame.pass === "count" ? "counting sort" : `radix: ${frame.pass}`}
            isHighlighted={panel === "work"}
        >
            <CellRow
                cells={frame.row.map((item, index) => ({
                    key: item?.id ?? `empty-${index}`,
                    label: item ? item.value : "·",
                    state: tone(item),
                }))}
            />
            <p className="muted" style={{ margin: "8px 0" }}>
                Bucket sizes: {frame.buckets.map(bucket => bucket.length).join(" · ")}
            </p>
            <StatRow label="Comparisons" value={0} />
            <StatRow label="Moves" value={frame.moves} tickOn={frame.moves} isActive />
        </SidePanel>
    );
}

function linesFor(frame: Frame): number[] {
    const isRadix = frame.pass !== "count";
    if (frame.phase === "start") return isRadix ? [5] : [1, 2];
    const lines = frame.phase === "drop" || frame.phase === "dropped" ? [3] : [4];
    return isRadix ? [6, 7, ...lines] : lines;
}

const DEFAULT_INPUT: Input = {
    small: [3, 1, 4, 1, 0, 3],
    large: [32, 15, 23, 51, 12, 35],
    buckets: 6,
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "counting-radix-sort");
const after = (pass: Pass, phase: Phase) =>
    at(frame => frame.pass === pass && frame.phase === phase);

export const countingRadixSort: Lesson<Input, Frame> = {
    id: "counting-radix-sort",
    pseudocode: [
        "counting_sort(a, key):",
        "    buckets = one list per possible key",
        "    for x in a: buckets[key(x)].append(x)",
        "    a = every bucket in order, oldest first",
        "radix_sort(a):",
        "    for digit in ones, tens, …:",
        "        counting_sort(a, key = that digit)",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Sorting without comparing",
            short: "Idea",
            kind: "idea",
            frame: 0,
            body: (
                <p>
                    Every sort so far asked "is this one smaller than that one?" If the values are
                    small whole numbers, there is another way: give each possible value its own
                    bucket and drop every item straight into it.
                </p>
            ),
        },
        {
            title: "Each to its own bucket",
            short: "Buckets",
            kind: "step",
            badge: "Counting sort",
            frame: after("count", "dropped"),
            body: (
                <p>
                    Walk the row once. The value <em>is</em> the bucket number: 3 goes to bucket 3,
                    1 to bucket 1. The two 1s stack up in the same bucket. Not one comparison was
                    made.
                </p>
            ),
        },
        {
            title: "Read the buckets back",
            short: "Read back",
            kind: "step",
            badge: "Counting sort",
            frame: after("count", "collected"),
            panel: "work",
            body: (
                <p>
                    Empty the buckets from 0 upwards into the row: 0, 1, 1, 3, 3, 4. Sorted, after
                    one pass in and one pass out.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(n + k) for n items and k buckets. It only pays when k, the range of values, is small.",
                tone: "scale",
            },
        },
        {
            title: "Bigger numbers",
            short: "Bigger",
            kind: "problem",
            badge: "Radix sort",
            frame: at(frame => frame.pass === "ones" && frame.phase === "start"),
            body: (
                <p>
                    Values up to 51 would need 52 buckets. Instead, sort by{" "}
                    <strong>one digit at a time</strong>. Ten buckets are then always enough; six do
                    here, because no digit is above 5.
                </p>
            ),
        },
        {
            title: "By the last digit",
            short: "Ones",
            kind: "step",
            badge: "Radix sort",
            frame: after("ones", "dropped"),
            body: (
                <p>
                    First bucket every number by its <strong>last</strong> digit: 32 and 12 go to
                    bucket 2, 15 and 35 to bucket 5.
                </p>
            ),
        },
        {
            title: "Read them back",
            short: "Collect",
            kind: "step",
            badge: "Radix sort",
            frame: after("ones", "collected"),
            body: (
                <p>
                    Collect bucket by bucket, oldest first: 51, 32, 12, 23, 15, 35. The row is now
                    sorted by last digit only.
                </p>
            ),
        },
        {
            title: "Then by the first digit",
            short: "Tens",
            kind: "step",
            badge: "Radix sort",
            frame: after("tens", "dropped"),
            body: (
                <p>
                    Bucket again by the <strong>first</strong> digit. 12 and 15 share bucket 1, and
                    they arrive in last-digit order because each bucket keeps its arrival order.
                </p>
            ),
            note: {
                label: "THE WORD FOR IT",
                text: "A sort that keeps equal keys in their old order is called stable. Radix sort depends on it.",
                tone: "idea",
            },
        },
        {
            title: "Sorted, digit by digit",
            short: "Sorted",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "work",
            body: (
                <p>
                    Reading back gives 12, 15, 23, 32, 35, 51. Two passes, one per digit, and still
                    no comparisons.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(d × (n + b)) for d digits and b buckets. That beats n log n when the numbers have few digits.",
                tone: "scale",
            },
        },
    ],
    activeLines: linesFor,
    Scene,
    Side,
};
