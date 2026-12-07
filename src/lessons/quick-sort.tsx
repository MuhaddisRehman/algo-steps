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

type Phase = "start" | "pick" | "compare" | "swap" | "place" | "single" | "done";

type Frame = {
    items: Item[];
    /** The range being partitioned, both ends included. */
    low: number;
    high: number;
    /** Next slot for a value smaller than the pivot. */
    boundary: number;
    /** Slot being looked at. */
    scan: number | null;
    phase: Phase;
    /** Ids of items in their final slot. */
    placed: number[];
    comparisons: number;
    swaps: number;
};

const GAP = 1.2;
const HEIGHT_PER_UNIT = 0.36;

function makeFrames({ values }: Input): Frame[] {
    const items = values.map((value, id) => ({ id, value }));
    const placed: number[] = [];
    const frames: Frame[] = [];
    let comparisons = 0;
    let swaps = 0;
    const push = (
        phase: Phase,
        low: number,
        high: number,
        boundary: number,
        scan: number | null = null
    ) =>
        frames.push({
            items: [...items],
            low,
            high,
            boundary,
            scan,
            phase,
            placed: [...placed],
            comparisons,
            swaps,
        });
    const swap = (a: number, b: number) => {
        [items[a], items[b]] = [items[b], items[a]];
        swaps += 1;
    };

    const sort = (low: number, high: number) => {
        if (low > high) return;
        if (low === high) {
            placed.push(items[low].id);
            push("single", low, high, low);
            return;
        }
        const pivot = items[high].value;
        let boundary = low;
        push("pick", low, high, boundary);
        for (let scan = low; scan < high; scan += 1) {
            comparisons += 1;
            push("compare", low, high, boundary, scan);
            if (items[scan].value < pivot) {
                swap(boundary, scan);
                boundary += 1;
                push("swap", low, high, boundary, scan);
            }
        }
        swap(boundary, high);
        placed.push(items[boundary].id);
        push("place", low, high, boundary);
        sort(low, boundary - 1);
        sort(boundary + 1, high);
    };

    push("start", 0, values.length - 1, 0);
    sort(0, values.length - 1);
    push("done", 0, values.length - 1, 0);
    return frames;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const isPartitioning = ["pick", "compare", "swap"].includes(frame.phase);
    const pivotSlot = frame.phase === "place" ? frame.boundary : frame.high;
    const heightAt = (index: number) => frame.items[index].value * HEIGHT_PER_UNIT;

    return (
        <Stage label="Quick sort: partition around a pivot" caption="pivot = last in range">
            <Shelf
                count={frame.items.length}
                gap={GAP}
                range={frame.phase === "done" ? null : [frame.low, frame.high]}
            />
            {frame.items.map((item, index) => {
                const isInRange = index >= frame.low && index <= frame.high;
                const isPlaced = frame.placed.includes(item.id);
                let tone: BlockTone = isInRange ? "plain" : "faded";
                if (isPartitioning && isInRange && index < frame.boundary) tone = "tint";
                if (isPlaced) tone = "good";
                if (isPartitioning && index === frame.high) tone = "hot";
                if (index === frame.scan) tone = "dark";
                if (frame.phase === "place" && index === frame.boundary) tone = "hot";
                return (
                    <Block
                        key={item.id}
                        x={index * GAP}
                        y={0}
                        z={
                            SHELF.height +
                            (frame.phase === "place" && index === pivotSlot ? 0.5 : 0)
                        }
                        h={item.value * HEIGHT_PER_UNIT}
                        label={item.value}
                        tone={frame.phase === "done" ? "good" : tone}
                        enterDelay={item.id * 45}
                    />
                );
            })}
            {isPartitioning || frame.phase === "place" ? (
                <Tag
                    at={[pivotSlot * GAP + 0.5, 0.5, SHELF.height + heightAt(pivotSlot)]}
                    text={frame.phase === "place" ? "pivot in place" : "pivot"}
                    offset={[30, -60]}
                    isAccent
                />
            ) : null}
            {isPartitioning ? (
                <Tag
                    at={[frame.boundary * GAP + 0.5, SHELF.front, 0]}
                    text="i"
                    offset={[-16, 50]}
                />
            ) : null}
            {frame.scan !== null ? (
                <Tag at={[frame.scan * GAP + 0.5, SHELF.front, 0]} text="j" offset={[16, 50]} />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="Around the pivot"
            badge={`${frame.placed.length} / ${frame.items.length} placed`}
            isHighlighted={panel === "pivot"}
        >
            <CellRow
                cells={frame.items.map((item, index) => {
                    let state: CellState | null = null;
                    if (index < frame.low || index > frame.high) state = "dead";
                    if (frame.placed.includes(item.id) || frame.phase === "done") state = "good";
                    if (index === frame.scan) state = "hot";
                    return { key: item.id, label: item.value, state };
                })}
            />
            <StatRow
                label="Comparisons"
                value={frame.comparisons}
                tickOn={frame.comparisons}
                isActive={frame.phase === "compare"}
            />
            <StatRow
                label="Swaps"
                value={frame.swaps}
                tickOn={frame.swaps}
                isActive={frame.phase === "swap" || frame.phase === "place"}
            />
            <p className="muted">Left of i: smaller than the pivot. i to j: not smaller.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    pick: [2, 3],
    compare: [4, 5],
    swap: [6],
    place: [7],
    single: [2],
    done: [8, 9],
};

const DEFAULT_INPUT: Input = { values: [5, 2, 8, 3, 7, 1, 6, 4] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "quick-sort");

export const quickSort: Lesson<Input, Frame> = {
    id: "quick-sort",
    pseudocode: [
        "quick_sort(a, lo, hi):",
        "    if lo >= hi: return",
        "    pivot = a[hi]; i = lo",
        "    for j in lo .. hi - 1:",
        "        if a[j] < pivot:",
        "            swap a[i], a[j]; i = i + 1",
        "    swap a[i], a[hi]      # pivot lands at i",
        "    quick_sort(a, lo, i - 1)",
        "    quick_sort(a, i + 1, hi)",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Pick a pivot",
            short: "Pivot",
            kind: "idea",
            frame: at(frame => frame.phase === "pick"),
            body: (
                <>
                    <p>
                        Choose one block as the <strong>pivot</strong>. Here it is the last one,{" "}
                        <strong>4</strong>.
                    </p>
                    <p>
                        The plan: move everything smaller than 4 to its left and everything else to
                        its right. Then 4 is exactly where it belongs in the sorted row.
                    </p>
                </>
            ),
        },
        {
            title: "Smaller ones go left",
            short: "Swap 2",
            kind: "step",
            badge: "Partition",
            frame: at(frame => frame.phase === "swap" && frame.swaps === 1),
            panel: "pivot",
            body: (
                <p>
                    <code>j</code> walks the range. 5 is not smaller than 4, so it stays. 2 is
                    smaller, so it swaps into slot <code>i</code>, and <code>i</code> moves one
                    right. Everything left of <code>i</code> is now smaller than the pivot.
                </p>
            ),
        },
        {
            title: "Keep scanning",
            short: "Scan",
            kind: "step",
            badge: "Partition",
            frame: at(frame => frame.phase === "swap" && frame.swaps === 3),
            body: (
                <p>
                    3 and then 1 join the small side the same way. 8 and 7 are skipped: they are
                    already on the right of <code>i</code>, where large values belong.
                </p>
            ),
        },
        {
            title: "The pivot drops into place",
            short: "Place",
            kind: "step",
            badge: "Partition",
            frame: at(frame => frame.phase === "place"),
            body: (
                <p>
                    Swap the pivot into slot <code>i</code>. Three smaller blocks sit to its left,
                    four larger ones to its right, so <strong>4</strong> is in its final slot. It
                    never moves again.
                </p>
            ),
        },
        {
            title: "The same again, each side",
            short: "Recurse",
            kind: "step",
            badge: "Recurse",
            frame: at(frame => frame.phase === "place" && frame.placed.length === 2),
            body: (
                <p>
                    The two sides do not need each other any more. Partition the left side around
                    its own last block, 1, then the right side, and so on until every range is a
                    single block.
                </p>
            ),
        },
        {
            title: "Fast, usually",
            short: "Cost",
            kind: "cost",
            frame: TOUR.length - 1,
            panel: "pivot",
            body: (
                <p>
                    Each level of partitioning touches every block once. When pivots split ranges
                    roughly in half there are about log n levels: <strong>O(n log n)</strong>, with
                    no spare row needed.
                </p>
            ),
            note: {
                label: "COST",
                text: "A pivot that is always the smallest or largest gives n levels and O(n²). Picking a random pivot makes that very unlikely.",
                tone: "warn",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
