import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Input = { values: number[] };

type Item = { id: number; value: number };

type Phase = "start" | "split" | "compare" | "take" | "take-rest" | "merged" | "done";

type Frame = {
    /** The array; a slot is null while its item sits in the merge row. */
    row: (Item | null)[];
    /** The merge row in front, filled left to right during a merge. */
    output: (Item | null)[];
    /** Slots where the array is currently cut into separate runs. */
    cuts: number[];
    /** The run being merged: [lo, mid, hi). */
    active: [number, number, number] | null;
    /** Front items being compared. */
    pair: [number, number] | null;
    phase: Phase;
    comparisons: number;
};

const GAP = 1.15;
const CUT_GAP = 0.6;
const OUTPUT_Y = 2.6;
const HEIGHT_PER_UNIT = 0.3;

function makeFrames({ values }: Input): Frame[] {
    const row: (Item | null)[] = values.map((value, id) => ({ id, value }));
    const output: (Item | null)[] = values.map(() => null);
    const cuts: number[] = [];
    const frames: Frame[] = [];
    let comparisons = 0;
    const push = (
        phase: Phase,
        active: [number, number, number] | null = null,
        pair: [number, number] | null = null
    ) =>
        frames.push({
            row: [...row],
            output: [...output],
            cuts: [...cuts],
            active,
            pair,
            phase,
            comparisons,
        });

    const merge = (low: number, middle: number, high: number) => {
        const range: [number, number, number] = [low, middle, high];
        let left = low;
        let right = middle;
        let next = low;
        const take = (from: number, phase: Phase) => {
            output[next] = row[from];
            row[from] = null;
            next += 1;
            push(phase, range);
        };
        while (left < middle && right < high) {
            comparisons += 1;
            push("compare", range, [left, right]);
            if ((row[left] as Item).value <= (row[right] as Item).value) {
                take(left, "take");
                left += 1;
            } else {
                take(right, "take");
                right += 1;
            }
        }
        while (left < middle) take(left++, "take-rest");
        while (right < high) take(right++, "take-rest");
        for (let index = low; index < high; index += 1) {
            row[index] = output[index];
            output[index] = null;
        }
        cuts.splice(cuts.indexOf(middle), 1);
        push("merged", range);
    };

    const sort = (low: number, high: number) => {
        if (high - low <= 1) return;
        const middle = Math.floor((low + high) / 2);
        cuts.push(middle);
        push("split", [low, middle, high]);
        sort(low, middle);
        sort(middle, high);
        merge(low, middle, high);
    };

    push("start");
    sort(0, values.length);
    push("done");
    return frames;
}

function slotPosition(index: number, cuts: number[]): number {
    return index * GAP + cuts.filter(cut => cut <= index).length * CUT_GAP;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const placed: { item: Item; index: number; isOutput: boolean }[] = [];
    frame.row.forEach((item, index) => item && placed.push({ item, index, isOutput: false }));
    frame.output.forEach((item, index) => item && placed.push({ item, index, isOutput: true }));
    const isInActive = (index: number) =>
        frame.active !== null && index >= frame.active[0] && index < frame.active[2];
    const isMerging = frame.phase === "compare" || frame.phase.startsWith("take");
    const tagAt = frame.pair ?? null;

    return (
        <Stage label="Merge sort: split, sort the halves, merge" caption="merge sort">
            {isMerging && frame.active
                ? frame.output.map((item, index) =>
                      !item && isInActive(index) ? (
                          <Block
                              key={`slot-${index}`}
                              x={slotPosition(index, frame.cuts)}
                              y={OUTPUT_Y}
                              h={0.15}
                              tone="ghost"
                              isStatic
                          />
                      ) : null
                  )
                : null}
            {isMerging ? (
                <FloorText
                    at={[slotPosition(0, frame.cuts) - 1, OUTPUT_Y + 0.5, 0]}
                    text="merged"
                    size={13}
                />
            ) : null}
            {placed.map(({ item, index, isOutput }) => {
                let tone: BlockTone = "plain";
                if (frame.phase === "done") tone = "good";
                else if (isOutput) tone = "good";
                else if (frame.pair?.includes(index)) tone = "hot";
                else if (isInActive(index)) tone = frame.phase === "merged" ? "good" : "tint";
                return (
                    <Block
                        key={item.id}
                        x={slotPosition(index, frame.cuts)}
                        y={isOutput ? OUTPUT_Y : 0}
                        h={item.value * HEIGHT_PER_UNIT}
                        label={item.value}
                        tone={tone}
                        enterDelay={item.id * 45}
                    />
                );
            })}
            {tagAt ? (
                <Tag
                    at={[
                        (slotPosition(tagAt[0], frame.cuts) + slotPosition(tagAt[1], frame.cuts)) /
                            2 +
                            0.5,
                        0.5,
                        3,
                    ]}
                    text={`${frame.row[tagAt[0]]?.value} vs ${frame.row[tagAt[1]]?.value}`}
                    offset={[0, -50]}
                    isAccent
                />
            ) : null}
            {frame.phase === "split" && frame.active ? (
                <Tag
                    at={[slotPosition(frame.active[1], frame.cuts) - CUT_GAP / 2, 0.5, 0]}
                    text="split"
                    offset={[0, -110]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const levels = Math.ceil(Math.log2(input.values.length));
    return (
        <SidePanel
            title="The work"
            badge={countLabel(frame.comparisons, "compare")}
            isHighlighted={panel === "work"}
        >
            <CellRow
                cells={frame.row.map((item, index) => {
                    let state: CellState | null = item ? null : "dead";
                    if (frame.pair?.includes(index)) state = "hot";
                    if (frame.phase === "done") state = "good";
                    return { label: item ? item.value : "·", state };
                })}
            />
            <StatRow label="Runs" value={frame.cuts.length + 1} tickOn={frame.cuts.length} />
            <StatRow
                label="Comparisons"
                value={frame.comparisons}
                tickOn={frame.comparisons}
                isActive={frame.phase === "compare"}
            />
            <StatRow label="Levels of halving" hint="log₂ n" value={levels} />
            <p className="muted">Each level merges all n items once.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    split: [2, 3],
    compare: [8],
    take: [9],
    "take-rest": [10],
    merged: [11],
    done: [1],
};

const DEFAULT_INPUT: Input = { values: [5, 2, 8, 3, 7, 1, 6, 4] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "merge-sort");
const isFinalMerge = (frame: Frame) => frame.active?.[0] === 0 && frame.active[2] === 8;
const takenInFinalMerge = (frame: Frame) => frame.output.filter(Boolean).length;

export const mergeSort: Lesson<Input, Frame> = {
    id: "merge-sort",
    pseudocode: [
        "merge_sort(a, lo, hi):",
        "    if hi - lo <= 1: return",
        "    mid = (lo + hi) // 2",
        "    merge_sort(a, lo, mid)",
        "    merge_sort(a, mid, hi)",
        "    merge(a, lo, mid, hi)",
        "merge(a, lo, mid, hi):",
        "    while both halves have items:",
        "        take the smaller front item",
        "    take whatever is left",
        "    copy the merged run back",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Divide and conquer",
            short: "Idea",
            kind: "idea",
            frame: 0,
            body: (
                <>
                    <p>
                        Sorting eight blocks is hard. Sorting one block is free: it is already in
                        order. Merge sort turns the big job into many tiny ones.
                    </p>
                    <p>
                        Cut the row in half, sort each half, then <strong>merge</strong> the two
                        sorted halves into one.
                    </p>
                </>
            ),
        },
        {
            title: "Split in half",
            short: "Split",
            kind: "step",
            badge: "Divide",
            frame: at(frame => frame.phase === "split" && frame.cuts.length === 1),
            body: (
                <p>
                    The first cut goes in the middle: 5, 2, 8, 3 on the left and 7, 1, 6, 4 on the
                    right. Splitting costs nothing; it only decides where the halves are.
                </p>
            ),
        },
        {
            title: "Sort each half the same way",
            short: "Recurse",
            kind: "step",
            badge: "Recurse",
            frame: at(
                frame =>
                    frame.phase === "merged" && frame.active?.[0] === 4 && frame.active[2] === 8
            ),
            panel: "work",
            body: (
                <p>
                    Each half is cut again and again until every run holds one block, then the runs
                    are merged back up. Now the left half reads 2, 3, 5, 8 and the right half 1, 4,
                    6, 7.
                </p>
            ),
        },
        {
            title: "Merge: compare the fronts",
            short: "Compare",
            kind: "step",
            badge: "Merge",
            frame: at(frame => frame.phase === "compare" && isFinalMerge(frame)),
            body: (
                <p>
                    Both halves are sorted, so the smallest item overall is at the front of one of
                    them. Compare only the two fronts: <strong>2</strong> against <strong>1</strong>
                    .
                </p>
            ),
        },
        {
            title: "Keep taking the smaller",
            short: "Take",
            kind: "step",
            badge: "Merge",
            frame: at(
                frame =>
                    frame.phase === "take" && isFinalMerge(frame) && takenInFinalMerge(frame) === 5
            ),
            body: (
                <p>
                    Move the smaller front into the merged row and compare the new fronts. Every
                    comparison places one item for good, so merging n items takes at most n − 1
                    comparisons.
                </p>
            ),
        },
        {
            title: "n log n",
            short: "Cost",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "work",
            body: (
                <p>
                    Halving eight blocks takes three levels, and each level merges all eight once.
                    That is n work per level times log n levels: <strong>O(n log n)</strong>, on
                    every input.
                </p>
            ),
            note: {
                label: "COST",
                text: "A million items need about 20 million steps instead of the trillion a simple sort may need. The price is a spare row of memory.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
