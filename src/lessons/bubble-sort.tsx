import type { Lesson, LabProps, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { Shelf } from "../components/iso/shelf";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { values: number[] };

type Item = { id: number; value: number };

type Phase = "start" | "compare" | "swap" | "pass-done" | "done";

type Frame = {
    items: Item[];
    phase: Phase;
    pass: number;
    /** Left index of the pair being compared. */
    pair: number | null;
    /** Items from this index onwards are in their final place. */
    sortedFrom: number;
    comparisons: number;
    swaps: number;
};

const GAP = 1.25;
const HEIGHT_PER_UNIT = 0.42;

function makeFrames({ values }: Input): Frame[] {
    const items = values.map((value, id) => ({ id, value }));
    const count = items.length;
    let comparisons = 0;
    let swaps = 0;
    let sortedFrom = count;
    const frames: Frame[] = [];
    const push = (phase: Phase, pass: number, pair: number | null) =>
        frames.push({ items: [...items], phase, pass, pair, sortedFrom, comparisons, swaps });

    push("start", 0, null);
    for (let pass = 0; pass < count - 1; pass += 1) {
        let hasSwapped = false;
        for (let index = 0; index < count - 1 - pass; index += 1) {
            comparisons += 1;
            push("compare", pass + 1, index);
            if (items[index].value > items[index + 1].value) {
                [items[index], items[index + 1]] = [items[index + 1], items[index]];
                swaps += 1;
                hasSwapped = true;
                push("swap", pass + 1, index);
            }
        }
        sortedFrom = count - 1 - pass;
        if (!hasSwapped) {
            sortedFrom = 0;
            break;
        }
        push("pass-done", pass + 1, null);
    }
    sortedFrom = 0;
    push("done", frames[frames.length - 1].pass, null);
    return frames;
}

function pairLabel(frame: Frame): string {
    if (frame.pair === null) return "";
    const left = frame.items[frame.pair].value;
    const right = frame.items[frame.pair + 1].value;
    if (frame.phase === "swap") return `swapped → ${left}, ${right}`;
    return left > right ? `${left} > ${right}: swap` : `${left} ≤ ${right}: keep`;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const count = frame.items.length;
    const tallest = Math.max(...frame.items.map(item => item.value));
    const view = viewFor(
        [
            {
                x: -SHELF.margin,
                y: SHELF.back - 1,
                z: 0,
                w: count * GAP + 0.8,
                d: 4.4,
                h: tallest * HEIGHT_PER_UNIT + 1.8,
            },
        ],
        50,
        30
    );
    const positions = new Map(frame.items.map((item, index) => [item.id, index]));
    // Draw the block that steps out in front last, so nothing covers it.
    const drawOrder = [...frame.items].sort((left, right) => {
        const isStepping = (item: Item) =>
            frame.phase === "swap" &&
            frame.pair !== null &&
            positions.get(item.id) === frame.pair + 1
                ? 1
                : 0;
        return isStepping(left) - isStepping(right);
    });

    return (
        <Stage view={view} label="Bubble sort" caption={`Pass ${frame.pass}`}>
            <Shelf count={count} gap={GAP} range={null} />
            {drawOrder.map(item => {
                const index = positions.get(item.id) ?? 0;
                const isInPair =
                    frame.pair !== null && (index === frame.pair || index === frame.pair + 1);
                const isSorted = index >= frame.sortedFrom;
                // During a swap the block moving right steps out in front of the other one.
                const isSteppingOut =
                    frame.phase === "swap" && frame.pair !== null && index === frame.pair + 1;
                let tone: BlockTone = "plain";
                if (isSorted) tone = "good";
                if (isInPair) tone = frame.phase === "swap" ? "hot" : "tint";
                return (
                    <Block
                        key={item.id}
                        x={index * GAP}
                        y={isSteppingOut ? 0.75 : 0}
                        z={SHELF.height + (isInPair ? 0.3 : 0) + (isSteppingOut ? 0.6 : 0)}
                        h={item.value * HEIGHT_PER_UNIT}
                        label={item.value}
                        tone={tone}
                        enterDelay={item.id * 50}
                    />
                );
            })}
            {frame.pair !== null ? (
                <Tag
                    at={[
                        frame.pair * GAP + GAP / 2 + 0.5,
                        0.5,
                        SHELF.height +
                            0.3 +
                            Math.max(
                                frame.items[frame.pair].value,
                                frame.items[frame.pair + 1].value
                            ) *
                                HEIGHT_PER_UNIT,
                    ]}
                    text={pairLabel(frame)}
                    offset={[0, -56]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame }: SimulationProps<Input, Frame>) {
    return (
        <>
            <div className="cells">
                {frame.items.map((item, index) => {
                    let state = "";
                    if (index >= frame.sortedFrom) state = "is-good";
                    if (frame.pair !== null && (index === frame.pair || index === frame.pair + 1))
                        state = "is-hot";
                    return (
                        <span key={item.id} className={`cell ${state}`}>
                            {item.value}
                        </span>
                    );
                })}
            </div>
            <div style={{ marginTop: 10 }}>
                <div className="stat-row">
                    <span>Pass</span>
                    <span className="stat-value">{frame.pass}</span>
                </div>
                <div className={`stat-row${frame.phase === "compare" ? " is-active" : ""}`}>
                    <span>Comparisons</span>
                    <span className="stat-value">{frame.comparisons}</span>
                </div>
                <div className={`stat-row${frame.phase === "swap" ? " is-active" : ""}`}>
                    <span>Swaps</span>
                    <span className="stat-value">{frame.swaps}</span>
                </div>
            </div>
            <p className="muted">Green blocks are in their final place.</p>
        </>
    );
}

function shuffled(count: number): number[] {
    const values = Array.from({ length: count }, (_, index) => index + 1);
    for (let index = values.length - 1; index > 0; index -= 1) {
        const other = Math.floor(Math.random() * (index + 1));
        [values[index], values[other]] = [values[other], values[index]];
    }
    return values;
}

const PRESETS: { label: string; make: () => number[] }[] = [
    { label: "Random", make: () => shuffled(7) },
    { label: "Reversed", make: () => [7, 6, 5, 4, 3, 2, 1] },
    { label: "Nearly sorted", make: () => [1, 2, 3, 5, 4, 6, 7] },
    { label: "Already sorted", make: () => [1, 2, 3, 4, 5, 6, 7] },
];

function Lab({ setInput }: LabProps<Input>) {
    return (
        <div className="lab-controls">
            <div className="lab-row">
                <label>Input</label>
                {PRESETS.map(preset => (
                    <button
                        key={preset.label}
                        className="button button-small"
                        onClick={() => setInput({ values: preset.make() })}
                    >
                        {preset.label}
                    </button>
                ))}
            </div>
            <p className="muted">
                Compare the swap counts: reversed input is the worst case, sorted input stops after
                one pass.
            </p>
        </div>
    );
}

const DEFAULT_INPUT: Input = { values: [5, 2, 8, 3, 9, 1, 6] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = (predicate: (frame: Frame) => boolean) => Math.max(0, TOUR.findIndex(predicate));

export const bubbleSort: Lesson<Input, Frame> = {
    id: "bubble-sort",
    title: "Bubble Sort",
    chapterId: "sorting",
    summary: "Swap neighbours that are out of order until a full pass makes no swaps.",
    complexity: { best: "O(n)", average: "O(n²)", worst: "O(n²)", space: "O(1)" },
    pseudocode: [
        "bubble_sort(a):",
        "    for pass in 1 .. n-1:",
        "        swapped = false",
        "        for j in 0 .. n-1-pass:",
        "            if a[j] > a[j+1]:",
        "                swap a[j], a[j+1]",
        "                swapped = true",
        "        if not swapped: return",
    ],
    defaultInput: DEFAULT_INPUT,
    makeFrames,
    tourFrames: TOUR,
    steps: [
        {
            title: "A messy row",
            short: "Messy row",
            kind: "concept",
            frame: 0,
            body: (
                <p>
                    Seven blocks, each as tall as its number. We want them in order, shortest to
                    tallest, using only one move: <strong>swap two neighbours</strong>.
                </p>
            ),
        },
        {
            title: "Compare a pair",
            short: "Compare",
            kind: "action",
            frame: at(frame => frame.phase === "compare"),
            body: (
                <p>
                    Start at the left. Look at blocks 0 and 1: <strong>5</strong> and{" "}
                    <strong>2</strong>. The bigger one is on the left, so they are in the wrong
                    order.
                </p>
            ),
        },
        {
            title: "Swap them",
            short: "Swap",
            kind: "action",
            frame: at(frame => frame.phase === "swap"),
            body: (
                <p>Swap the pair. Then slide one place to the right and compare the next pair.</p>
            ),
        },
        {
            title: "Keep pairs that are fine",
            short: "Keep",
            kind: "action",
            frame: at(frame => frame.phase === "compare" && frame.pair === 1),
            body: (
                <p>
                    5 and 8 are already in order, so nothing moves. Only out-of-order neighbours are
                    swapped.
                </p>
            ),
        },
        {
            title: "The biggest bubbles up",
            short: "Pass 1",
            kind: "result",
            frame: at(frame => frame.phase === "pass-done"),
            body: (
                <p>
                    After one sweep, the tallest block (9) has been carried all the way to the right
                    end. It is now in its final place.
                </p>
            ),
            note: {
                label: "KEY IDEA",
                text: "Each pass locks one more block into place at the end.",
            },
        },
        {
            title: "Repeat on the rest",
            short: "Pass 2",
            kind: "action",
            frame: at(frame => frame.phase === "pass-done" && frame.pass === 2),
            body: (
                <p>
                    The next pass stops one block earlier, because the end is already done. Now 8 is
                    locked in too.
                </p>
            ),
        },
        {
            title: "Sorted",
            short: "Sorted",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Passes continue until one makes no swaps at all. Then every pair is in order, so
                    the whole row is sorted.
                </p>
            ),
        },
        {
            title: "What it costs",
            short: "Cost",
            kind: "concept",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Up to n − 1 passes, each with up to n − 1 comparisons: <strong>O(n²)</strong>.
                    On input that is already sorted, one pass with no swaps ends it: O(n).
                </p>
            ),
            note: {
                label: "IN PRACTICE",
                text: "Bubble sort is for learning. Real libraries use O(n log n) sorts.",
                tone: "warn",
            },
        },
    ],
    activeLines: frame =>
        ({ start: [1, 2, 3], compare: [4, 5], swap: [6, 7], "pass-done": [2, 3], done: [8] })[
            frame.phase
        ],
    describe: frame => {
        if (frame.phase === "start") return "Unsorted input. Pass 1 starts at the left.";
        if (frame.phase === "compare" || frame.phase === "swap")
            return `Pass ${frame.pass}, pair ${frame.pair}–${(frame.pair ?? 0) + 1}: ${pairLabel(frame)}.`;
        if (frame.phase === "pass-done")
            return `Pass ${frame.pass} done. Index ${frame.sortedFrom} onwards is final.`;
        return `Sorted after ${frame.comparisons} comparisons and ${frame.swaps} swaps.`;
    },
    sideTitle: "The array",
    Scene,
    Side,
    Lab,
    quiz: [
        {
            question: "After the first pass of bubble sort, what is guaranteed?",
            options: [
                "The smallest item is first",
                "The largest item is last",
                "Half the array is sorted",
            ],
            answer: 1,
            why: "The largest item wins every comparison it is in, so it is carried to the end.",
        },
        {
            question: "Which input makes bubble sort do the most swaps?",
            options: ["Already sorted", "Reversed", "Random"],
            answer: 1,
            why: "In reversed input every pair is out of order, so every comparison swaps.",
        },
        {
            question: "Why is bubble sort O(n) on already sorted input (with the early exit)?",
            options: [
                "It skips comparisons",
                "The first pass makes no swaps, so it stops",
                "It uses binary search",
            ],
            answer: 1,
            why: "One pass of n − 1 comparisons and zero swaps triggers the early return.",
        },
    ],
};
