import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { slotX } from "../components/iso/layout";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { BlockRow } from "../components/iso/block-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { weights: number[]; days: number };

type Phase = "start" | "check" | "go-left" | "go-right" | "found" | "reveal";

type Frame = {
    low: number;
    high: number;
    middle: number | null;
    phase: Phase;
    /** Capacity tried so far → whether it fits in the day limit. */
    verdicts: [number, boolean][];
    /** Packages grouped into days for the capacity being checked. */
    loads: number[][];
    checks: number;
};

const GAP = 1.2;
const PACKAGE_Y = -3.2;

/** Fills each day until the next package would not fit, the way the check works. */
function packDays(weights: number[], capacity: number): number[][] {
    const loads: number[][] = [[]];
    let total = 0;
    for (const weight of weights) {
        if (total + weight > capacity) {
            loads.push([]);
            total = 0;
        }
        loads[loads.length - 1].push(weight);
        total += weight;
    }
    return loads;
}

function makeFrames({ weights, days }: Input): Frame[] {
    let low = Math.max(...weights);
    let high = weights.reduce((sum, weight) => sum + weight, 0);
    const verdicts: [number, boolean][] = [];
    const frames: Frame[] = [];
    let checks = 0;
    const push = (phase: Phase, middle: number | null, loads: number[][] = []) =>
        frames.push({ low, high, middle, phase, verdicts: [...verdicts], loads, checks });

    push("start", null);
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        const loads = packDays(weights, middle);
        checks += 1;
        verdicts.push([middle, loads.length <= days]);
        push("check", middle, loads);
        if (loads.length <= days) {
            high = middle;
            push("go-left", middle, loads);
        } else {
            low = middle + 1;
            push("go-right", middle, loads);
        }
    }
    push("found", low, packDays(weights, low));
    // Show what every capacity would have answered: a hidden sorted row of no, then yes.
    const smallest = Math.max(...weights);
    const largest = weights.reduce((sum, weight) => sum + weight, 0);
    verdicts.length = 0;
    for (let capacity = smallest; capacity <= largest; capacity += 1)
        verdicts.push([capacity, packDays(weights, capacity).length <= days]);
    push("reveal", low, packDays(weights, low));
    return frames;
}

function candidates(weights: number[]): number[] {
    const smallest = Math.max(...weights);
    const largest = weights.reduce((sum, weight) => sum + weight, 0);
    return Array.from({ length: largest - smallest + 1 }, (_, index) => smallest + index);
}

function tagText(frame: Frame, days: number): string {
    if (frame.middle === null) return "";
    const used = frame.loads.length;
    if (frame.phase === "found" || frame.phase === "reveal")
        return `smallest that works: ${frame.middle}`;
    const verdict = used <= days ? "fits ✓" : "too small ✗";
    return `capacity ${frame.middle}: ${countLabel(used, "day")}, ${verdict}`;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const values = candidates(input.weights);
    const first = values[0];
    const verdictOf = new Map(frame.verdicts);
    const isOver = frame.phase === "found" || frame.phase === "reveal";
    const cells: RowCell[] = values.map(value => {
        const isIn = value >= frame.low && value <= frame.high;
        const verdict = verdictOf.get(value);
        let tone: RowCell["tone"] = isIn ? "plain" : "faded";
        if (verdict !== undefined) tone = verdict ? "good" : "faded";
        if (value === frame.middle) tone = isOver ? "good" : "hot";
        return { label: value, tone, isLifted: value === frame.middle, isOut: !isIn && !isOver };
    });
    // packages laid out day by day behind the row, one extra gap between days
    let cursor = 0;
    const packages = frame.loads.flatMap((load, day) => {
        const blocks = load.map((weight, index) => ({ weight, day, x: cursor + index * 1.1 }));
        cursor += load.length * 1.1 + 0.8;
        return blocks;
    });

    return (
        <Stage
            label={`Smallest truck that ships everything in ${input.days} days`}
            caption={`ship in ${input.days} days`}
        >
            <BlockRow
                cells={cells}
                gap={GAP}
                showIndexes={false}
                range={isOver ? null : [frame.low - first, frame.high - first]}
            />
            {values.map(value => {
                const verdict = verdictOf.get(value);
                if (verdict === undefined) return null;
                return (
                    <FloorText
                        key={`verdict-${value}`}
                        at={[slotX(value - first, GAP) + 0.5, SHELF.front + 0.5, 0]}
                        text={verdict ? "yes" : "no"}
                        isAccent={value === frame.middle}
                    />
                );
            })}
            {packages.map((item, index) => (
                <Block
                    key={`package-${index}`}
                    x={item.x}
                    y={PACKAGE_Y}
                    w={0.9}
                    d={0.9}
                    h={item.weight * 0.3}
                    label={item.weight}
                    labelSize={13}
                    tone={item.day % 2 === 0 ? "tint" : "plain"}
                />
            ))}
            {frame.loads.length > 0 ? (
                <FloorText at={[-1.2, PACKAGE_Y + 0.45, 0]} text="days" size={13} />
            ) : null}
            {!isOver ? (
                <>
                    <Tag
                        at={[slotX(frame.low - first, GAP) + 0.5, SHELF.front, 0]}
                        text="lo"
                        offset={[-20, 60]}
                    />
                    <Tag
                        at={[slotX(frame.high - first, GAP) + 0.5, SHELF.front, 0]}
                        text="hi"
                        offset={[20, 60]}
                    />
                </>
            ) : null}
            {frame.middle !== null ? (
                <Tag
                    at={[slotX(frame.middle - first, GAP) + 0.5, 0.5, SHELF.height + 1.9]}
                    text={tagText(frame, input.days)}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const values = candidates(input.weights);
    const verdictOf = new Map(frame.verdicts);
    return (
        <>
            <SidePanel
                title="The search"
                badge={countLabel(frame.checks, "check")}
                isHighlighted={panel === "search"}
            >
                <CellRow
                    cells={values.map(value => {
                        let state: CellState | null = null;
                        if (value < frame.low || value > frame.high) state = "dead";
                        if (verdictOf.get(value)) state = "good";
                        if (value === frame.middle) state = "hot";
                        return { label: value, state };
                    })}
                />
                <StatRow label="lo" hint="largest known to fail, plus one" value={frame.low} />
                <StatRow label="hi" hint="smallest known to work" value={frame.high} />
            </SidePanel>
            <SidePanel title="Checks needed" isHighlighted={panel === "cost"}>
                <StatRow label="Halving" value={frame.checks} isActive />
                <StatRow label="Trying every capacity" value={values.length} />
                <p className="muted">
                    Each check costs one pass over the packages, so the total is O(n log range).
                </p>
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1, 2],
    check: [4, 5, 10],
    "go-left": [6],
    "go-right": [8],
    found: [9],
    reveal: [3],
};

const DEFAULT_INPUT: Input = { weights: [5, 2, 1, 4], days: 2 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "binary-search-on-answer");

export const binarySearchOnAnswer: Lesson<Input, Frame> = {
    id: "binary-search-on-answer",
    pseudocode: [
        "smallest_capacity(weights, days):",
        "    lo = max(weights); hi = sum(weights)",
        "    while lo < hi:",
        "        mid = (lo + hi) // 2",
        "        if fits(weights, mid, days):",
        "            hi = mid       # mid works, try smaller",
        "        else:",
        "            lo = mid + 1   # mid and below all fail",
        "    return lo",
        "fits: fill each day until the next one overflows",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "No array to search",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <>
                    <p>
                        Four packages weighing 5, 2, 1 and 4 must ship, in order, within{" "}
                        <strong>2 days</strong>. What is the smallest truck capacity that manages
                        it?
                    </p>
                    <p>
                        The answer lies between 5 (the heaviest package) and 12 (everything in one
                        day). Those eight capacities are our row.
                    </p>
                </>
            ),
        },
        {
            title: "Guess the middle and check",
            short: "Check 8",
            kind: "step",
            frame: at(frame => frame.phase === "check" && frame.checks === 1),
            panel: "search",
            body: (
                <p>
                    Try capacity <strong>8</strong>: fill each day until the next package would
                    overflow. Day one takes 5 + 2 + 1, day two takes 4. It fits, so 8 works, and
                    every bigger truck works too.
                </p>
            ),
        },
        {
            title: "Too small",
            short: "Check 6",
            kind: "step",
            frame: at(frame => frame.phase === "go-right"),
            body: (
                <p>
                    With <code>hi</code> at 8, the middle is 6. Packing needs three days, so 6
                    fails, and so does everything below it. Move <code>lo</code> to 7.
                </p>
            ),
        },
        {
            title: "Closing in",
            short: "Check 7",
            kind: "step",
            frame: at(frame => frame.phase === "found"),
            body: (
                <p>
                    7 is the only candidate left to try. 5 + 2 on day one and 1 + 4 on day two: it
                    fits. <code>lo</code> and <code>hi</code> meet at <strong>7</strong>.
                </p>
            ),
        },
        {
            title: "The sorted row was hidden",
            short: "Why",
            kind: "idea",
            badge: "Why it works",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Ask "does this capacity work?" for every candidate and the answers line up as{" "}
                    <strong>no, no, yes, yes, …</strong> A bigger truck never makes things worse, so
                    the answers are sorted, and binary search finds where no turns into yes.
                </p>
            ),
        },
        {
            title: "Smallest that works",
            short: "Pattern",
            kind: "result",
            badge: "Pattern",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    Look for this shape: a range of possible answers, and a yes/no check that flips
                    only once. Then search the answers instead of the data.
                </p>
            ),
            note: {
                label: "COST",
                text: "log₂(range) checks, each one a pass over the n items.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
