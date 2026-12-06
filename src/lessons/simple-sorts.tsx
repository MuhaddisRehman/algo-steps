import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { ChartIcon, LayersIcon } from "../components/icons";
import { SidePanel } from "../components/side-panel";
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

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="The row"
                badge={`pass ${frame.pass}`}
                icon={<LayersIcon size={15} />}
                isHighlighted={panel === "row"}
            >
                <div className="cells">
                    {frame.items.map((item, index) => {
                        let state = "";
                        if (index >= frame.sortedFrom) state = "is-good";
                        if (
                            frame.pair !== null &&
                            (index === frame.pair || index === frame.pair + 1)
                        )
                            state = "is-hot";
                        return (
                            <span key={item.id} className={`cell ${state}`}>
                                {item.value}
                            </span>
                        );
                    })}
                </div>
                <p className="muted" style={{ marginTop: 8 }}>
                    Green blocks are in their final place.
                </p>
            </SidePanel>
            <SidePanel
                title="Work done"
                icon={<ChartIcon size={15} />}
                isHighlighted={panel === "cost"}
            >
                <div className={`stat-row${frame.phase === "compare" ? " is-active" : ""}`}>
                    <span>Comparisons</span>
                    <span key={frame.comparisons} className="stat-value tick">
                        {frame.comparisons}
                    </span>
                </div>
                <div className={`stat-row${frame.phase === "swap" ? " is-active" : ""}`}>
                    <span>Swaps</span>
                    <span key={frame.swaps} className="stat-value tick">
                        {frame.swaps}
                    </span>
                </div>
            </SidePanel>
        </>
    );
}

const DEFAULT_INPUT: Input = { values: [5, 2, 8, 3, 9, 1, 6] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = (predicate: (frame: Frame) => boolean) => Math.max(0, TOUR.findIndex(predicate));

export const simpleSorts: Lesson<Input, Frame> = {
    id: "simple-sorts",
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
    input: DEFAULT_INPUT,
    makeFrames,
    tourFrames: TOUR,
    steps: [
        {
            title: "A messy row",
            short: "Messy row",
            kind: "problem",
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
            panel: "code",
            short: "Compare",
            kind: "step",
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
            kind: "step",
            frame: at(frame => frame.phase === "swap"),
            body: (
                <p>Swap the pair. Then slide one place to the right and compare the next pair.</p>
            ),
        },
        {
            title: "Keep pairs that are fine",
            short: "Keep",
            kind: "step",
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
            panel: "row",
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
            kind: "step",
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
            panel: "cost",
            short: "Cost",
            kind: "cost",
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
        {
            title: "A close cousin: insertion sort",
            short: "Insertion",
            kind: "idea",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Insertion sort takes each block in turn and slides it left until it fits among
                    the blocks already sorted. It is also <strong>O(n²)</strong> in the worst case,
                    but it does fewer swaps, and on nearly sorted input it is close to O(n).
                </p>
            ),
            note: {
                label: "NOTICE",
                text: "Both are simple sorts: they only compare and swap neighbours.",
            },
        },
    ],
    activeLines: frame =>
        ({ start: [1, 2, 3], compare: [4, 5], swap: [6, 7], "pass-done": [2, 3], done: [8] })[
            frame.phase
        ],
    Scene,
    Side,
};
