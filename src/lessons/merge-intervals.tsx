import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Interval = { name: string; start: number; end: number };

type Input = { intervals: Interval[]; span: number };

type Phase = "start" | "sorted" | "open" | "stretch" | "gap" | "done";

type Frame = {
    phase: Phase;
    /** Indexes into the input, in the order the rows are drawn. */
    order: number[];
    /** Input index being looked at. */
    focus: number | null;
    merged: [number, number][];
};

const UNIT = 1.2;
const TAG_TEXT: Partial<Record<Phase, string>> = {
    open: "new run",
    stretch: "overlap: stretch",
    gap: "gap: new run",
};
const LANE = 1.5;
const BAR_D = 0.9;
const BAR_H = 0.45;

function makeFrames({ intervals }: Input): Frame[] {
    const frames: Frame[] = [];
    let order = intervals.map((_, index) => index);
    const merged: [number, number][] = [];
    const add = (phase: Phase, focus: number | null) =>
        frames.push({
            phase,
            order: [...order],
            focus,
            merged: merged.map(run => [...run] as [number, number]),
        });

    add("start", null);
    order = [...order].sort((first, second) => intervals[first].start - intervals[second].start);
    add("sorted", null);
    for (const index of order) {
        const { start, end } = intervals[index];
        const last = merged[merged.length - 1];
        if (!last) {
            merged.push([start, end]);
            add("open", index);
        } else if (start <= last[1]) {
            // overlaps the current run: stretch its end
            last[1] = Math.max(last[1], end);
            add("stretch", index);
        } else {
            merged.push([start, end]);
            add("gap", index);
        }
    }
    add("done", null);
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const mergedY = frame.order.length * LANE + 0.6;
    const isDone = frame.phase === "done";
    const lastRun = frame.merged.length - 1;

    return (
        <Stage label="Intervals on a timeline" caption="sort by start, then sweep once">
            {Array.from({ length: input.span + 1 }, (_, tick) => (
                <FloorText
                    key={`tick-${tick}`}
                    at={[tick * UNIT, -0.7, 0]}
                    text={String(tick)}
                    size={13}
                />
            ))}
            {frame.order.map((index, lane) => {
                const interval = input.intervals[index];
                const position = frame.order.indexOf(index);
                const isSeen = frame.focus !== null && frame.order.indexOf(frame.focus) >= position;
                let tone: BlockTone = "plain";
                if (index === frame.focus) tone = "hot";
                else if (isSeen || isDone) tone = "faded";
                return (
                    <Block
                        key={interval.name}
                        x={interval.start * UNIT}
                        y={lane * LANE}
                        z={index === frame.focus ? 0.4 : 0}
                        w={(interval.end - interval.start) * UNIT}
                        d={BAR_D}
                        h={BAR_H}
                        label={interval.name}
                        tone={tone}
                    />
                );
            })}
            <FloorText at={[-1.4, mergedY + BAR_D / 2, 0]} text="merged" size={13} />
            {frame.merged.map(([start, end], index) => (
                <Block
                    key={`run-${start}`}
                    x={start * UNIT}
                    y={mergedY}
                    w={(end - start) * UNIT}
                    d={BAR_D}
                    h={BAR_H}
                    label={`${start}–${end}`}
                    labelSize={15}
                    tone={index === lastRun && !isDone ? "tint" : "good"}
                />
            ))}
            {frame.focus !== null ? (
                <Tag
                    at={[frame.merged[lastRun][1] * UNIT, mergedY + BAR_D / 2, BAR_H]}
                    text={TAG_TEXT[frame.phase] ?? ""}
                    offset={[60, 40]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel title="On the timeline" isHighlighted={panel === "timeline"}>
            <CellRow
                label="intervals"
                cells={frame.order.map(index => {
                    const { name, start, end } = input.intervals[index];
                    return {
                        key: name,
                        label: `${name} ${start}–${end}`,
                        state: index === frame.focus ? "hot" : null,
                    };
                })}
            />
            <CellRow
                label="merged"
                cells={frame.merged.map(([start, end]) => ({
                    key: start,
                    label: `${start}–${end}`,
                    state: "good",
                }))}
                emptyLabel="nothing merged yet"
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    sorted: [2],
    open: [4, 7],
    stretch: [4, 5, 6],
    gap: [4, 7],
    done: [8],
};

const DEFAULT_INPUT: Input = {
    span: 7,
    intervals: [
        { name: "A", start: 4, end: 7 },
        { name: "B", start: 0, end: 2 },
        { name: "C", start: 1, end: 3 },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "merge-intervals");

export const mergeIntervals: Lesson<Input, Frame> = {
    id: "merge-intervals",
    pseudocode: [
        "merge(intervals):",
        "    sort intervals by start",
        "    merged = []",
        "    for (start, end) in intervals:",
        "        if merged and start <= merged.last.end:",
        "            merged.last.end = max(merged.last.end, end)",
        "        else: merged.append((start, end))",
        "    return merged",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Overlapping stretches",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    Three bookings on a timeline: A from 4 to 7, B from 0 to 2, C from 1 to 3. Where
                    they overlap, join them, so we end up with the times that are busy.
                </p>
            ),
        },
        {
            title: "Sort by start",
            short: "Sort",
            kind: "step",
            badge: "Setup",
            frame: at(frame => frame.phase === "sorted"),
            panel: "timeline",
            body: (
                <p>
                    Order them by start time: B, C, A. Now anything that overlaps the current run
                    must come right after it, so one sweep is enough.
                </p>
            ),
        },
        {
            title: "Start a run",
            short: "Open",
            kind: "step",
            frame: at(frame => frame.phase === "open"),
            body: <p>B opens the first merged run, from 0 to 2.</p>,
        },
        {
            title: "It overlaps: stretch",
            short: "Stretch",
            kind: "step",
            frame: at(frame => frame.phase === "stretch"),
            body: (
                <p>
                    C starts at 1, before the run ends at 2. They overlap, so the run's end moves
                    out to the larger end: 0 to <strong>3</strong>.
                </p>
            ),
        },
        {
            title: "A gap: start again",
            short: "Gap",
            kind: "step",
            frame: at(frame => frame.phase === "gap"),
            body: (
                <p>
                    A starts at 4, after the run ends at 3. Nothing later can bridge that gap, since
                    later intervals start even later. Close the run and open a new one, 4 to 7.
                </p>
            ),
        },
        {
            title: "Two stretches",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    The busy times are 0–3 and 4–7. Each interval was looked at once after the sort.
                </p>
            ),
            note: {
                label: "COST",
                text: "The sort costs O(n log n); the sweep is only O(n).",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
