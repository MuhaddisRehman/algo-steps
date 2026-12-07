import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { slotX } from "../components/iso/layout";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { BlockRow } from "../components/iso/block-row";
import { SidePanel } from "../components/side-panel";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { items: string[] };

type Item = { id: number; value: number; name: string };

type Algorithm = "selection" | "insertion";

type Phase = "start" | "swap" | "sorted" | "shift" | "stop";

type Frame = {
    items: Item[];
    algorithm: Algorithm;
    phase: Phase;
    /** Slots that just swapped, or the key and the equal value it stopped at. */
    pair: [number, number] | null;
    /** The swap carried an item past an equal one. */
    isJump: boolean;
};

const GAP = 1.4;
const HEIGHT_PER_UNIT = 0.5;

function parse(items: string[]): Item[] {
    return items.map((name, id) => ({ id, name, value: parseInt(name, 10) }));
}

function makeFrames({ items: names }: Input): Frame[] {
    const frames: Frame[] = [];
    let items = parse(names);
    let algorithm: Algorithm = "selection";
    const push = (phase: Phase, pair: [number, number] | null = null, isJump = false) =>
        frames.push({ items: [...items], algorithm, phase, pair, isJump });

    push("start");
    for (let start = 0; start < items.length - 1; start += 1) {
        let minimum = start;
        for (let scan = start + 1; scan < items.length; scan += 1)
            if (items[scan].value < items[minimum].value) minimum = scan;
        if (minimum === start) continue;
        // does the item at `start` leap over an equal value on its way to `minimum`?
        const isJump = items
            .slice(start + 1, minimum)
            .some(item => item.value === items[start].value);
        [items[start], items[minimum]] = [items[minimum], items[start]];
        push("swap", [start, minimum], isJump);
    }
    push("sorted");

    items = parse(names);
    algorithm = "insertion";
    push("start");
    for (let index = 1; index < items.length; index += 1) {
        let key = index;
        while (key > 0 && items[key - 1].value > items[key].value) {
            [items[key - 1], items[key]] = [items[key], items[key - 1]];
            push("shift", [key - 1, key]);
            key -= 1;
        }
        if (key > 0 && items[key - 1].value === items[key].value) push("stop", [key - 1, key]);
    }
    push("sorted");
    return frames;
}

/** Whether every pair of equal values is still in its original order. */
function isOrderKept(items: Item[]): boolean {
    return items.every((item, index) =>
        items.slice(index + 1).every(later => later.value !== item.value || later.id > item.id)
    );
}

function tagText(frame: Frame): string | null {
    if (!frame.pair) return null;
    const [left, right] = frame.pair.map(index => frame.items[index].name);
    if (frame.phase === "swap") return frame.isJump ? `${right} jumps over its twin` : "swap";
    if (frame.phase === "stop") return `${right} stops behind ${left}`;
    return `${left} shifts past ${right}`;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const twins = new Set(
        frame.items
            .filter(item => frame.items.some(other => other !== item && other.value === item.value))
            .map(item => item.id)
    );
    const cells: RowCell[] = frame.items.map((item, index) => {
        let tone: RowCell["tone"] = twins.has(item.id) ? "tint" : "plain";
        if (frame.pair?.includes(index))
            tone = frame.isJump || frame.phase === "stop" ? "hot" : "dark";
        if (frame.phase === "sorted" && twins.has(item.id))
            tone = isOrderKept(frame.items) ? "good" : "hot";
        return { key: item.id, label: item.name, tone, h: item.value * HEIGHT_PER_UNIT };
    });
    const text = tagText(frame);
    const focus = frame.pair ? Math.max(...frame.pair) : 0;

    return (
        <Stage
            label="Two items with the same key"
            caption={frame.algorithm === "selection" ? "selection sort" : "insertion sort"}
        >
            <BlockRow cells={cells} gap={GAP} />
            {text ? (
                <Tag
                    at={[slotX(focus, GAP) + 0.5, 0.5, SHELF.height + 1.6]}
                    text={text}
                    offset={[40, -60]}
                    isAccent
                />
            ) : null}
            {frame.phase === "sorted" ? (
                <Tag
                    at={[slotX(2.5, GAP), 0.5, SHELF.height + 1.6]}
                    text={isOrderKept(frame.items) ? "3a still before 3b" : "3b now before 3a"}
                    offset={[40, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

const SORTS: [string, boolean][] = [
    ["Insertion", true],
    ["Merge", true],
    ["Counting, radix", true],
    ["Selection", false],
    ["Quick", false],
    ["Heap", false],
];

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="At a glance"
                badge={frame.algorithm === "selection" ? "selection" : "insertion"}
                isHighlighted={panel === "glance"}
            >
                <CellRow
                    cells={frame.items.map((item, index) => {
                        let state: CellState | null = null;
                        if (frame.pair?.includes(index)) state = "hot";
                        return { key: item.id, label: item.name, state };
                    })}
                />
                <StatRow
                    label="Twins in their old order?"
                    value={isOrderKept(frame.items) ? "yes" : "no"}
                    isActive={!isOrderKept(frame.items)}
                />
            </SidePanel>
            <SidePanel title="Stable or not" isHighlighted={panel === "sorts"}>
                {SORTS.map(([name, isStable]) => (
                    <StatRow key={name} label={name} value={isStable ? "stable" : "not stable"} />
                ))}
            </SidePanel>
            <SidePanel title="The floor for comparing" isHighlighted={panel === "limit"}>
                {[4, 8, 12].map(count => {
                    let orders = 1;
                    for (let factor = 2; factor <= count; factor += 1) orders *= factor;
                    return (
                        <StatRow
                            key={count}
                            label={`n = ${count}`}
                            hint={`${orders.toLocaleString()} orders`}
                            value={`≥ ${Math.ceil(Math.log2(orders))} compares`}
                        />
                    );
                })}
            </SidePanel>
        </>
    );
}

function linesFor(frame: Frame): number[] {
    if (frame.algorithm === "selection")
        return { start: [1], swap: [3, 4], sorted: [2], shift: [], stop: [] }[frame.phase];
    return { start: [5], swap: [], sorted: [6], shift: [8, 9], stop: [8] }[frame.phase];
}

const DEFAULT_INPUT: Input = { items: ["3a", "1", "3b", "2"] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "stability-and-limits");

export const stabilityAndLimits: Lesson<Input, Frame> = {
    id: "stability-and-limits",
    pseudocode: [
        "selection_sort(a):           # not stable",
        "    for i in 0 .. n - 2:",
        "        m = slot of the smallest in a[i..]",
        "        swap a[i], a[m]       # a long jump",
        "insertion_sort(a):           # stable",
        "    for i in 1 .. n - 1:",
        "        j = i",
        "        while j > 0 and a[j-1] > a[j]:   # strictly",
        "            swap a[j-1], a[j]; j = j - 1",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "When two keys are equal",
            short: "Twins",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Two blocks have the same key, 3. We tag them <strong>3a</strong> and{" "}
                    <strong>3b</strong> so we can tell them apart. Any sort puts both 3s after 1 and
                    2. The question is which 3 comes first.
                </p>
            ),
        },
        {
            title: "A long swap jumps the queue",
            short: "Unstable",
            kind: "warning",
            badge: "Unstable",
            frame: at(frame => frame.isJump),
            body: (
                <p>
                    Selection sort looks for the smallest of 3a, 3b and 2, and swaps 2 into slot 1.
                    That one long swap throws 3a to the far end, past its twin 3b.
                </p>
            ),
        },
        {
            title: "Why anyone minds",
            short: "Why",
            kind: "concept",
            badge: "Why",
            frame: at(frame => frame.algorithm === "selection" && frame.phase === "sorted"),
            panel: "glance",
            body: (
                <p>
                    The row is sorted, but the twins swapped places. That matters when you sort in
                    stages: sort emails by time, then by sender, and you expect each sender's emails
                    to stay in time order. An unstable sort can scramble them.
                </p>
            ),
        },
        {
            title: "Insertion never passes an equal",
            short: "Stable",
            kind: "step",
            badge: "Stable",
            frame: at(frame => frame.algorithm === "insertion" && frame.phase === "sorted"),
            panel: "glance",
            body: (
                <p>
                    Insertion sort only moves a block past neighbours that are{" "}
                    <strong>strictly</strong> bigger. 3b stopped behind 3a, and 2 slid past both, so
                    the twins end in their original order: a <strong>stable</strong> sort.
                </p>
            ),
        },
        {
            title: "Which sorts are which",
            short: "Summary",
            kind: "concept",
            badge: "Summary",
            frame: TOUR.length - 1,
            panel: "sorts",
            body: (
                <p>
                    Sorts that only move items short distances, or copy them in order, tend to be
                    stable. Sorts that make long swaps across the row are usually not, unless extra
                    care is taken.
                </p>
            ),
        },
        {
            title: "How fast can sorting be?",
            short: "Limit",
            kind: "idea",
            badge: "Limit",
            frame: TOUR.length - 1,
            panel: "limit",
            body: (
                <p>
                    n items can arrive in n! different orders, and a sort must tell them all apart.
                    Each comparison is a yes-or-no answer, so at best it halves the orders still
                    possible. That needs at least log₂(n!) comparisons.
                </p>
            ),
        },
        {
            title: "n log n is the floor",
            short: "Floor",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "limit",
            body: (
                <p>
                    log₂(n!) grows like n log n. So merge sort and quick sort are as fast as any
                    comparison sort can be. Counting and radix sort go below it only because they
                    never compare.
                </p>
            ),
            note: {
                label: "THE LIMIT",
                text: "No sort that works by comparing pairs can beat O(n log n) in the worst case.",
                tone: "scale",
            },
        },
    ],
    activeLines: linesFor,
    Scene,
    Side,
};
