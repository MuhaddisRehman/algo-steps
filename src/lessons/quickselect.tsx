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
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { values: number[]; target: number };

type Item = { id: number; value: number };

type Phase = "start" | "pick" | "compare" | "swap" | "place" | "discard" | "found";

type Frame = {
    items: Item[];
    /** The range still in play, both ends included. */
    low: number;
    high: number;
    boundary: number;
    scan: number | null;
    /** Slot where the last pivot landed. */
    pivotSlot: number | null;
    phase: Phase;
    comparisons: number;
    partitions: number;
};

const GAP = 1.2;
const HEIGHT_PER_UNIT = 0.36;

function makeFrames({ values, target }: Input): Frame[] {
    const items = values.map((value, id) => ({ id, value }));
    const frames: Frame[] = [];
    let low = 0;
    let high = values.length - 1;
    let comparisons = 0;
    let partitions = 0;
    const push = (
        phase: Phase,
        boundary: number,
        scan: number | null = null,
        pivotSlot: number | null = null
    ) =>
        frames.push({
            items: [...items],
            low,
            high,
            boundary,
            scan,
            pivotSlot,
            phase,
            comparisons,
            partitions,
        });
    const swap = (a: number, b: number) => ([items[a], items[b]] = [items[b], items[a]]);

    push("start", low);
    for (;;) {
        const pivot = items[high].value;
        let boundary = low;
        partitions += 1;
        push("pick", boundary);
        for (let scan = low; scan < high; scan += 1) {
            comparisons += 1;
            push("compare", boundary, scan);
            if (items[scan].value < pivot) {
                swap(boundary, scan);
                boundary += 1;
                push("swap", boundary, scan);
            }
        }
        swap(boundary, high);
        push("place", boundary, null, boundary);
        if (boundary === target) break;
        // keep only the side that holds the target slot
        if (target < boundary) high = boundary - 1;
        else low = boundary + 1;
        push("discard", low, null, boundary);
    }
    push("found", target, null, target);
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const isPartitioning = ["pick", "compare", "swap"].includes(frame.phase);
    const isFound = frame.phase === "found";
    const pivotSlot = isPartitioning ? frame.high : frame.pivotSlot;

    return (
        <Stage
            label={`Find the value that belongs in slot ${input.target}`}
            caption={`target slot = ${input.target}`}
        >
            <Shelf
                count={frame.items.length}
                gap={GAP}
                range={isFound ? [input.target, input.target] : [frame.low, frame.high]}
            />
            <FloorText
                at={[input.target * GAP + 0.5, SHELF.front + 0.9, 0]}
                text="target"
                isAccent
            />
            {frame.items.map((item, index) => {
                const isInRange = index >= frame.low && index <= frame.high;
                let tone: BlockTone = isInRange ? "plain" : "faded";
                if (isPartitioning && isInRange && index < frame.boundary) tone = "tint";
                if (index === pivotSlot) tone = "hot";
                if (index === frame.scan) tone = "dark";
                if (isFound && index === input.target) tone = "good";
                const isOut = !isInRange && !isFound;
                return (
                    <Block
                        key={item.id}
                        x={index * GAP}
                        y={isOut ? -0.5 : 0}
                        z={SHELF.height + (isOut ? 1 : 0)}
                        h={item.value * HEIGHT_PER_UNIT}
                        label={item.value}
                        tone={tone}
                        enterDelay={item.id * 45}
                    />
                );
            })}
            {pivotSlot !== null ? (
                <Tag
                    at={[
                        pivotSlot * GAP + 0.5,
                        0.5,
                        SHELF.height + frame.items[pivotSlot].value * HEIGHT_PER_UNIT,
                    ]}
                    text={
                        isFound
                            ? `slot ${input.target} holds ${frame.items[input.target].value}`
                            : frame.phase === "place" || frame.phase === "discard"
                              ? `pivot lands in slot ${pivotSlot}`
                              : "pivot"
                    }
                    offset={[30, -60]}
                    isAccent
                />
            ) : null}
            {frame.scan !== null ? (
                <Tag at={[frame.scan * GAP + 0.5, SHELF.front, 0]} text="j" offset={[16, 50]} />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const total = frame.items.length;
    return (
        <>
            <SidePanel
                title="The search"
                badge={`${frame.high - frame.low + 1} left`}
                isHighlighted={panel === "search"}
            >
                <CellRow
                    cells={frame.items.map((item, index) => {
                        let state: CellState | null = null;
                        if (index < frame.low || index > frame.high) state = "dead";
                        if (index === frame.pivotSlot) state = "hot";
                        if (frame.phase === "found" && index === input.target) state = "good";
                        return { key: item.id, label: item.value, state };
                    })}
                />
                <StatRow label="Partitions" value={frame.partitions} tickOn={frame.partitions} />
                <StatRow
                    label="Comparisons"
                    value={frame.comparisons}
                    tickOn={frame.comparisons}
                    isActive={frame.phase === "compare"}
                />
            </SidePanel>
            <SidePanel title="Work per round" isHighlighted={panel === "cost"}>
                <StatRow label="Round 1" value={total} />
                <StatRow label="Round 2" hint="about half" value={total / 2} />
                <StatRow label="Round 3" hint="about a quarter" value={total / 4} />
                <p className="muted">n + n/2 + n/4 + … stays under 2n.</p>
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    pick: [2, 3],
    compare: [3],
    swap: [3],
    place: [3, 4],
    discard: [5, 6],
    found: [4],
};

const DEFAULT_INPUT: Input = { values: [5, 2, 8, 3, 7, 1, 6, 4], target: 4 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "quickselect");

export const quickselect: Lesson<Input, Frame> = {
    id: "quickselect",
    pseudocode: [
        "select(a, k):            # value for sorted slot k",
        "    while true:",
        "        p = partition(a, lo, hi)   # as in quick sort",
        "        if p == k: return a[k]",
        "        if k < p: hi = p - 1      # keep the left side",
        "        else: lo = p + 1           # keep the right side",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "One item, not the whole order",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Which value would sit in slot <strong>4</strong> if the row were sorted? That is
                    the 5th smallest, or the median of eight. Sorting everything would answer it,
                    but does far more work than needed.
                </p>
            ),
        },
        {
            title: "Partition once",
            short: "Partition",
            kind: "step",
            frame: at(frame => frame.phase === "place"),
            panel: "search",
            body: (
                <p>
                    Partition around the last block, 4, exactly as quick sort does. The pivot lands
                    in slot 3, its final sorted slot. Smaller values are left of it, larger ones
                    right.
                </p>
            ),
        },
        {
            title: "Throw one side away",
            short: "Discard",
            kind: "step",
            frame: at(frame => frame.phase === "discard"),
            body: (
                <p>
                    The target slot 4 is right of slot 3, so the answer must be among the larger
                    values. The left side can never matter again. Unlike quick sort, we only follow{" "}
                    <strong>one</strong> side.
                </p>
            ),
        },
        {
            title: "Partition what is left",
            short: "Again",
            kind: "step",
            frame: at(frame => frame.phase === "compare" && frame.partitions === 2),
            body: (
                <p>
                    Partition slots 4 to 7 around their last block, 5. Nothing there is smaller than
                    5, so <code>j</code> walks past every block without a swap.
                </p>
            ),
        },
        {
            title: "The pivot lands on the cell",
            short: "Found",
            kind: "result",
            badge: "Found",
            frame: at(frame => frame.phase === "found"),
            body: (
                <p>
                    5 swaps into slot 4, the target. A pivot always ends in its final sorted slot,
                    so the answer is <strong>5</strong>. The rest of the row is still unsorted, and
                    that is fine.
                </p>
            ),
        },
        {
            title: "Half the work each time",
            short: "Cost",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    Each round partitions only the side that is left, which is about half the size
                    of the last one. The work adds up to less than 2n: <strong>O(n)</strong> on
                    average, faster than sorting.
                </p>
            ),
            note: {
                label: "COST",
                text: "Bad pivots every time can still make it O(n²); a random pivot avoids that in practice.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
