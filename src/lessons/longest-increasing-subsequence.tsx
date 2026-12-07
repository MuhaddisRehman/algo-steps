import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { slotX } from "../components/iso/layout";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { BlockRow } from "../components/iso/block-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { values: number[] };

type Phase = "start" | "init" | "compare" | "settle" | "done";

type Frame = {
    /** longest[i] = length of the longest rising run that ends at slot i. */
    longest: (number | null)[];
    /** Slot each run came from, for reading the run back. */
    previous: (number | null)[];
    phase: Phase;
    current: number | null;
    /** Earlier slot being looked at. */
    other: number | null;
    isSmaller: boolean;
    comparisons: number;
};

const GAP = 1.4;
const LONGEST_Y = 2.8;
const HEIGHT_PER_UNIT = 0.45;

function makeFrames({ values }: Input): Frame[] {
    const longest: (number | null)[] = values.map(() => null);
    const previous: (number | null)[] = values.map(() => null);
    const frames: Frame[] = [];
    let comparisons = 0;
    const push = (
        phase: Phase,
        current: number | null = null,
        other: number | null = null,
        isSmaller = false
    ) =>
        frames.push({
            longest: [...longest],
            previous: [...previous],
            phase,
            current,
            other,
            isSmaller,
            comparisons,
        });

    push("start");
    values.forEach((_, index) => (longest[index] = 1));
    push("init");
    for (let index = 1; index < values.length; index += 1) {
        for (let other = 0; other < index; other += 1) {
            comparisons += 1;
            const isSmaller = values[other] < values[index];
            if (isSmaller && (longest[other] as number) + 1 > (longest[index] as number)) {
                longest[index] = (longest[other] as number) + 1;
                previous[index] = other;
            }
            push("compare", index, other, isSmaller);
        }
        push("settle", index);
    }
    push("done");
    return frames;
}

/** Slots of the longest run, read back through `previous`. */
function bestRun(frame: Frame): number[] {
    let end = 0;
    frame.longest.forEach((length, index) => {
        if ((length ?? 0) > (frame.longest[end] ?? 0)) end = index;
    });
    const run: number[] = [];
    for (let slot: number | null = end; slot !== null; slot = frame.previous[slot])
        run.unshift(slot);
    return run;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { values } = input;
    const run = frame.phase === "done" ? bestRun(frame) : [];
    const cells: RowCell[] = values.map((value, index) => {
        let tone: RowCell["tone"] = "plain";
        if (index === frame.other) tone = frame.isSmaller ? "tint" : "faded";
        if (index === frame.current) tone = "hot";
        if (run.includes(index)) tone = "good";
        return {
            label: value,
            tone,
            h: value * HEIGHT_PER_UNIT,
            isLifted: index === frame.current,
        };
    });
    let text: string | null = null;
    if (frame.phase === "compare" && frame.current !== null && frame.other !== null) {
        const [mine, theirs] = [values[frame.current], values[frame.other]];
        text = frame.isSmaller
            ? `${theirs} < ${mine}: ${frame.longest[frame.other]} + 1`
            : `${theirs} ≥ ${mine}: skip`;
    }
    if (frame.phase === "settle" && frame.current !== null)
        text = `longest ending at ${values[frame.current]}: ${frame.longest[frame.current]}`;
    if (frame.phase === "done") text = `rising run: ${run.map(slot => values[slot]).join(", ")}`;
    const focus = frame.current ?? (run.length > 0 ? run[run.length - 1] : 0);

    return (
        <Stage
            label="Longest rising run with gaps allowed"
            caption="longest increasing subsequence"
        >
            <BlockRow cells={cells} gap={GAP} />
            <FloorText at={[-1.4, 0.7, 0]} text="number" size={13} />
            <FloorText at={[-1.4, LONGEST_Y + 0.5, 0]} text="longest" size={13} />
            {frame.longest.map((length, index) => {
                let tone: BlockTone = length === null ? "ghost" : "plain";
                if (index === frame.current) tone = "hot";
                if (index === frame.other && frame.isSmaller) tone = "tint";
                if (run.includes(index)) tone = "good";
                return (
                    <Block
                        key={`longest-${index}`}
                        x={slotX(index, GAP)}
                        y={LONGEST_Y}
                        h={length === null ? 0.15 : 0.25 + length * 0.3}
                        label={length ?? ""}
                        labelSize={16}
                        tone={tone}
                    />
                );
            })}
            {text ? (
                <Tag
                    at={[
                        slotX(focus, GAP) + 0.5,
                        0.5,
                        SHELF.height + 0.9 + values[focus] * HEIGHT_PER_UNIT,
                    ]}
                    text={text}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const best = Math.max(0, ...frame.longest.map(length => length ?? 0));
    return (
        <SidePanel
            title="Progress"
            badge={`longest so far ${best}`}
            isHighlighted={panel === "progress"}
        >
            <CellRow
                label="numbers"
                cells={input.values.map((value, index) => {
                    let state: CellState | null = null;
                    if (index === frame.current) state = "hot";
                    if (index === frame.other) state = frame.isSmaller ? "live" : "dead";
                    return { label: value, state };
                })}
            />
            <CellRow
                label="longest"
                cells={frame.longest.map((length, index) => ({
                    label: length ?? "·",
                    state:
                        length === best && best > 0
                            ? "good"
                            : index === frame.current
                              ? "hot"
                              : null,
                }))}
            />
            <StatRow
                label="Comparisons"
                value={frame.comparisons}
                tickOn={frame.comparisons}
                isActive={frame.phase === "compare"}
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    init: [1],
    compare: [3, 4, 5],
    settle: [2],
    done: [6],
};

const DEFAULT_INPUT: Input = { values: [3, 1, 4, 2, 5] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "longest-increasing-subsequence");
const comparing = (current: number, other: number) =>
    at(frame => frame.phase === "compare" && frame.current === current && frame.other === other);

export const longestIncreasingSubsequence: Lesson<Input, Frame> = {
    id: "longest-increasing-subsequence",
    pseudocode: [
        "longest[i] = 1 for every i",
        "for i in 1 .. n - 1:",
        "    for j in 0 .. i - 1:",
        "        if a[j] < a[i]:",
        "            longest[i] = max(longest[i], longest[j] + 1)",
        "return the biggest value in longest",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Rising, with gaps allowed",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    From 3, 1, 4, 2, 5, pick numbers that keep rising, left to right. You may skip
                    numbers but not reorder them. 1, 4, 5 works; so does 3, 4, 5. How long can such
                    a run be?
                </p>
            ),
        },
        {
            title: "The best run ending here",
            short: "Idea",
            kind: "idea",
            frame: at(frame => frame.phase === "init"),
            panel: "progress",
            body: (
                <p>
                    Ask a smaller question for every slot: how long is the best rising run that{" "}
                    <strong>ends exactly here</strong>? Each number on its own is a run of 1, so
                    every cell starts at 1.
                </p>
            ),
        },
        {
            title: "Follow something smaller",
            short: "Extend",
            kind: "step",
            frame: comparing(2, 0),
            body: (
                <p>
                    For 4, look at every earlier number. 3 is smaller, so a run ending at 3 can be
                    extended by 4: that gives 1 + 1 = <strong>2</strong>.
                </p>
            ),
        },
        {
            title: "Only the smaller ones count",
            short: "Skip",
            kind: "step",
            frame: comparing(3, 2),
            body: (
                <p>
                    For 2, the earlier 4 is bigger. A rising run cannot go from 4 down to 2, so that
                    cell is skipped. Only 1, which is smaller, extends to 2.
                </p>
            ),
        },
        {
            title: "Take the best of them",
            short: "Best",
            kind: "step",
            frame: at(frame => frame.phase === "settle" && frame.current === 4),
            body: (
                <p>
                    Every earlier number is smaller than 5. Of their runs, the longest is 2 (ending
                    at 4 or at 2), so the run ending at 5 has length 2 + 1 = <strong>3</strong>.
                </p>
            ),
        },
        {
            title: "The biggest number in the row",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "progress",
            body: (
                <p>
                    The answer is the largest value in the bottom row, <strong>3</strong>. It need
                    not be in the last slot. Remembering where each run came from reads one back: 3,
                    4, 5.
                </p>
            ),
            note: {
                label: "COST",
                text: "Each slot looks at every earlier slot: O(n²). A cleverer method with binary search does it in O(n log n).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
