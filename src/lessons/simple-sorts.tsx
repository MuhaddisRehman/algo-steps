import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { Shelf } from "../components/iso/shelf";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { values: number[] };

type Item = { id: number; value: number };

type Algorithm = "selection" | "insertion";

type Phase =
    | "start"
    | "scan"
    | "found-min"
    | "swap"
    | "insertion-start"
    | "lift"
    | "shift"
    | "drop"
    | "done";

type Frame = {
    items: Item[];
    algorithm: Algorithm;
    phase: Phase;
    /** Slots before this index form the sorted part. */
    sortedUpTo: number;
    /** Slot being compared with the smallest so far (selection sort). */
    scan: number | null;
    /** Slot of the smallest value seen in this pass (selection sort). */
    minimum: number | null;
    /** Slot of the lifted key (insertion sort). */
    key: number | null;
    comparisons: number;
    moves: number;
};

const GAP = 1.25;
const HEIGHT_PER_UNIT = 0.42;

function makeFrames({ values }: Input): Frame[] {
    const frames: Frame[] = [];
    let items = values.map((value, id) => ({ id, value }));
    let algorithm: Algorithm = "selection";
    let comparisons = 0;
    let moves = 0;
    const push = (
        phase: Phase,
        sortedUpTo: number,
        marks: { scan?: number; minimum?: number; key?: number } = {}
    ) =>
        frames.push({
            items: [...items],
            algorithm,
            phase,
            sortedUpTo,
            scan: marks.scan ?? null,
            minimum: marks.minimum ?? null,
            key: marks.key ?? null,
            comparisons,
            moves,
        });

    push("start", 0);
    for (let start = 0; start < items.length - 1; start += 1) {
        let minimum = start;
        for (let scan = start + 1; scan < items.length; scan += 1) {
            comparisons += 1;
            if (items[scan].value < items[minimum].value) minimum = scan;
            push("scan", start, { scan, minimum });
        }
        push("found-min", start, { minimum });
        [items[start], items[minimum]] = [items[minimum], items[start]];
        if (minimum !== start) moves += 1;
        push("swap", start + 1, { minimum: start });
    }
    push("done", items.length);

    // Insertion sort starts again from the same messy row.
    items = values.map((value, id) => ({ id, value }));
    algorithm = "insertion";
    comparisons = 0;
    moves = 0;
    push("insertion-start", 1);
    for (let index = 1; index < items.length; index += 1) {
        let key = index;
        push("lift", index, { key });
        while (key > 0) {
            comparisons += 1;
            if (items[key - 1].value <= items[key].value) break;
            [items[key - 1], items[key]] = [items[key], items[key - 1]];
            key -= 1;
            moves += 1;
            push("shift", index, { key });
        }
        push("drop", index + 1, { key });
    }
    push("done", items.length);
    return frames;
}

function message(frame: Frame): string | null {
    if (frame.phase === "scan" || frame.phase === "found-min") return "min";
    if (frame.phase === "swap") return "placed";
    if (frame.phase === "lift" || frame.phase === "shift") return "key";
    if (frame.phase === "drop") return "drop";
    return null;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const count = frame.items.length;
    const marked = frame.algorithm === "selection" ? frame.minimum : frame.key;
    const isLiftedPhase = frame.phase === "lift" || frame.phase === "shift";
    const label = message(frame);

    return (
        <Stage
            label={frame.algorithm === "selection" ? "Selection sort" : "Insertion sort"}
            caption={frame.algorithm === "selection" ? "selection sort" : "insertion sort"}
        >
            <Shelf count={count} gap={GAP} range={null} />
            {frame.items.map((item, index) => {
                const isDone = frame.phase === "done";
                let tone: BlockTone = "plain";
                if (index < frame.sortedUpTo)
                    tone = frame.algorithm === "selection" || isDone ? "good" : "tint";
                if (index === frame.scan) tone = "dark";
                if (index === marked && !isDone) tone = "hot";
                const isLifted = isLiftedPhase && index === frame.key;
                return (
                    <Block
                        key={item.id}
                        x={index * GAP}
                        y={0}
                        z={SHELF.height + (isLifted ? 1.2 : 0)}
                        h={item.value * HEIGHT_PER_UNIT}
                        label={item.value}
                        tone={tone}
                        enterDelay={item.id * 50}
                    />
                );
            })}
            {marked !== null && label ? (
                <Tag
                    at={[
                        marked * GAP + 0.5,
                        0.5,
                        SHELF.height +
                            (isLiftedPhase ? 1.2 : 0) +
                            frame.items[marked].value * HEIGHT_PER_UNIT,
                    ]}
                    text={label}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, frames, panel }: SimulationProps<Input, Frame>) {
    const totals = (algorithm: Algorithm) => {
        const runs = frames.filter(item => item.algorithm === algorithm);
        const last = runs[runs.length - 1];
        return last ? `${last.comparisons} / ${last.moves}` : "–";
    };
    return (
        <>
            <SidePanel
                title="Progress"
                badge={`${frame.sortedUpTo} / ${frame.items.length} sorted`}
                isHighlighted={panel === "row"}
            >
                <CellRow
                    cells={frame.items.map((item, index) => {
                        let state: CellState | null = index < frame.sortedUpTo ? "good" : null;
                        if (index === frame.minimum || index === frame.key) state = "hot";
                        return { key: item.id, label: item.value, state };
                    })}
                />
                <StatRow
                    label="Comparisons"
                    value={frame.comparisons}
                    tickOn={frame.comparisons}
                    isActive={frame.phase === "scan" || frame.phase === "shift"}
                />
                <StatRow
                    label={frame.algorithm === "selection" ? "Swaps" : "Shifts"}
                    value={frame.moves}
                    tickOn={frame.moves}
                    isActive={frame.phase === "swap" || frame.phase === "shift"}
                />
            </SidePanel>
            <SidePanel title="Side by side" isHighlighted={panel === "cost"}>
                <StatRow label="Selection" hint="compares / swaps" value={totals("selection")} />
                <StatRow label="Insertion" hint="compares / shifts" value={totals("insertion")} />
                <p className="muted">Both are O(n²) in the worst case.</p>
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    scan: [3],
    "found-min": [3],
    swap: [4],
    "insertion-start": [5, 6],
    lift: [7],
    shift: [8, 9],
    drop: [10],
    done: [2],
};

const DEFAULT_INPUT: Input = { values: [5, 2, 8, 3, 1, 6] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "simple-sorts");
const dropOf = (value: number) =>
    at(frame => frame.phase === "drop" && frame.items[frame.key ?? 0].value === value);

export const simpleSorts: Lesson<Input, Frame> = {
    id: "simple-sorts",
    pseudocode: [
        "selection_sort(a):",
        "    for i in 0 .. n - 2:",
        "        m = slot of the smallest in a[i..]",
        "        swap a[i], a[m]",
        "insertion_sort(a):",
        "    for i in 1 .. n - 1:",
        "        lift key = a[i]",
        "        while the value left of key is bigger:",
        "            shift that value one slot right",
        "        drop key into the gap",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Put them in order",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Six blocks, each as tall as its number. We want them shortest to tallest. Two
                    simple ways to do it build a <strong>sorted part</strong> on the left, one block
                    at a time.
                </p>
            ),
        },
        {
            title: "Selection: find the smallest",
            short: "Smallest",
            kind: "step",
            badge: "Selection sort",
            frame: at(frame => frame.phase === "found-min" && frame.sortedUpTo === 0),
            panel: "row",
            body: (
                <p>
                    Walk the whole row and remember the smallest value seen so far. After five
                    comparisons the <code>min</code> marker sits on <strong>1</strong>. Swap it into
                    slot 0.
                </p>
            ),
        },
        {
            title: "Then the next smallest",
            short: "Next",
            kind: "step",
            badge: "Selection sort",
            frame: at(
                frame =>
                    frame.algorithm === "selection" &&
                    frame.phase === "swap" &&
                    frame.sortedUpTo === 3
            ),
            body: (
                <p>
                    Each pass scans only the unsorted part. 2 was already in place, then 3 was found
                    and swapped with 8. The green part grows by one block per pass.
                </p>
            ),
        },
        {
            title: "Until nothing is left",
            short: "Sorted",
            kind: "result",
            badge: "Selection sort",
            frame: at(frame => frame.algorithm === "selection" && frame.phase === "done"),
            panel: "row",
            body: (
                <p>
                    When one block is left it must be the largest, so the row is sorted. Selection
                    sort did very few swaps, but it compared every remaining pair.
                </p>
            ),
            note: {
                label: "COST",
                text: "5 + 4 + 3 + 2 + 1 = 15 comparisons, whatever the input: O(n²).",
                tone: "scale",
            },
        },
        {
            title: "Insertion: a sorted part",
            short: "Insertion",
            kind: "concept",
            badge: "Insertion sort",
            frame: at(frame => frame.phase === "insertion-start"),
            body: (
                <p>
                    Start again from the messy row. A single block on its own is already sorted, so
                    the sorted part begins as just <strong>5</strong>.
                </p>
            ),
        },
        {
            title: "Lift, shift, drop",
            short: "Insert 3",
            kind: "step",
            badge: "Insertion sort",
            frame: dropOf(3),
            body: (
                <p>
                    Lift the next block, the <code>key</code>. Slide each bigger block in the sorted
                    part one slot right, then drop the key into the gap. 3 passed 8 and 5 and
                    stopped at 2.
                </p>
            ),
        },
        {
            title: "Only as far as needed",
            short: "Insert 6",
            kind: "step",
            badge: "Insertion sort",
            frame: dropOf(6),
            body: (
                <p>
                    The key stops as soon as the block to its left is not bigger. 6 only had to pass
                    8. A row that is almost sorted needs almost no shifting.
                </p>
            ),
        },
        {
            title: "Simple, and sometimes right",
            short: "Compare",
            kind: "result",
            badge: "Compare",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    Both sorts are <strong>O(n²)</strong> in the worst case, but they are short,
                    need no extra memory, and are quick on small rows. Insertion sort did 11
                    comparisons here against selection sort's 15.
                </p>
            ),
            note: {
                label: "ALSO",
                text: "Fast library sorts switch to insertion sort for short runs of a few items.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
