import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { slotX } from "../components/iso/layout";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { FloorText } from "../components/iso/floor-text";

type Input = { values: number[]; window: number };

type Phase = "start" | "pop-back" | "push" | "expire";

type Frame = {
    index: number;
    /** Candidate indexes, front first; their values only fall from front to back. */
    candidates: number[];
    /** Maximum of each full window so far. */
    maxima: number[];
    phase: Phase;
    /** Index thrown out by this frame. */
    removed: number | null;
};

const GAP = 1.2;
const LANE = 3.2;

function makeFrames({ values, window }: Input): Frame[] {
    const candidates: number[] = [];
    const maxima: number[] = [];
    const frames: Frame[] = [];
    const add = (phase: Phase, index: number, removed: number | null = null) =>
        frames.push({ index, candidates: [...candidates], maxima: [...maxima], phase, removed });

    add("start", -1);
    values.forEach((value, index) => {
        while (candidates.length > 0 && values[candidates[candidates.length - 1]] <= value) {
            const beaten = candidates.pop() as number;
            add("pop-back", index, beaten);
        }
        candidates.push(index);
        if (candidates[0] < index - window + 1) {
            const expired = candidates.shift() as number;
            add("expire", index, expired);
        }
        if (index >= window - 1) maxima.push(values[candidates[0]]);
        add("push", index);
    });
    return frames;
}

function statusText(input: Input, frame: Frame): string {
    const value = input.values[frame.index];
    if (frame.phase === "pop-back" && frame.removed !== null)
        return `${value} ≥ ${input.values[frame.removed]}: drop ${input.values[frame.removed]}`;
    if (frame.phase === "expire" && frame.removed !== null)
        return `${input.values[frame.removed]} left the window`;
    if (frame.phase === "push") {
        const isFull = frame.index >= input.window - 1;
        return isFull ? `window max = ${frame.maxima[frame.maxima.length - 1]}` : `keep ${value}`;
    }
    return `max of every ${input.window} in a row`;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { values, window } = input;
    const start = Math.max(frame.index - window + 1, 0);
    const cells: RowCell[] = values.map((value, index) => {
        const isCandidate = frame.candidates.includes(index);
        return {
            label: value,
            tone: index === frame.candidates[0] ? "good" : isCandidate ? "tint" : "plain",
            isLifted: index === frame.index,
            isOut: index > frame.index,
        };
    });
    return (
        <Stage label="Sliding window maximum" caption={`window of ${window}`}>
            <BlockRow
                cells={cells}
                gap={GAP}
                range={frame.index >= 0 ? [start, frame.index] : null}
            />
            <FloorText at={[-1.2, LANE + 0.5, 0]} text="CANDIDATES" size={11} />
            {frame.candidates.map((index, position) => (
                <Block
                    key={`candidate-${index}`}
                    x={position * GAP}
                    y={LANE}
                    h={0.7}
                    label={values[index]}
                    tone={position === 0 ? "good" : "tint"}
                />
            ))}
            {frame.removed !== null ? (
                <Block
                    key={`candidate-${frame.removed}`}
                    x={(frame.phase === "expire" ? -1 : frame.candidates.length) * GAP}
                    y={LANE + 1.2}
                    z={0.3}
                    h={0.7}
                    label={values[frame.removed]}
                    tone="faded"
                />
            ) : null}
            {frame.candidates.length > 0 ? (
                <Tag at={[0.5, LANE + 1, 0]} text="front" offset={[-30, 46]} />
            ) : null}
            <Tag
                at={[slotX(Math.max(frame.index, 0), GAP) + 0.5, 0.5, 1.6]}
                text={statusText(input, frame)}
                offset={[0, -90]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const windows = input.values.length - input.window + 1;
    return (
        <SidePanel
            title="Candidates"
            badge={`${frame.candidates.length} kept`}
            isHighlighted={panel === "candidates"}
        >
            <CellRow
                label="Candidates, front first"
                cells={frame.candidates.map((index, position) => ({
                    label: input.values[index],
                    state: (position === 0 ? "good" : "live") as CellState,
                }))}
                emptyLabel="empty"
            />
            <p className="muted" style={{ marginTop: 8 }}>
                Window maxima so far:
            </p>
            <CellRow
                label="Window maxima"
                cells={frame.maxima.map(value => ({ label: value, state: "good" }))}
                emptyLabel="none yet"
            />
            <StatRow label="Windows" value={`${frame.maxima.length} / ${windows}`} isActive />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1, 2],
    "pop-back": [4, 5],
    push: [6, 8, 9],
    expire: [7],
};

const DEFAULT_INPUT: Input = { values: [4, 2, 5, 1, 3, 6], window: 3 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "monotonic-queue");

export const monotonicQueue: Lesson<Input, Frame> = {
    id: "monotonic-queue",
    pseudocode: [
        "window_max(a, k):",
        "    candidates = deque of indexes",
        "    for i in 0 .. n - 1:",
        "        while candidates and a[back] <= a[i]:",
        "            pop_back",
        "        push_back i",
        "        if front < i - k + 1: pop_front",
        "        if i >= k - 1:",
        "            record a[front]",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "The biggest in every window",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Slide a window of 3 along the row and report the biggest value in each position.
                    Rescanning every window costs n × k. We want one pass.
                </p>
            ),
        },
        {
            title: "Keep the candidates",
            short: "Candidates",
            kind: "step",
            frame: at(frame => frame.phase === "push" && frame.index === 1),
            panel: "candidates",
            body: (
                <p>
                    Keep a deque of values that could still be a window's maximum. 4 goes in. 2 is
                    smaller, but 4 will leave first, so 2 might win later: it goes in behind 4.
                </p>
            ),
        },
        {
            title: "Bigger and newer beats both",
            short: "5 arrives",
            kind: "step",
            frame: at(frame => frame.phase === "push" && frame.index === 2),
            body: (
                <p>
                    5 is bigger than 2 and than 4, and it will stay in the window longer than both.
                    Neither can ever be a maximum again, so both are dropped from the back. The
                    first window's maximum is the front: 5.
                </p>
            ),
            note: {
                label: "WHY “MONOTONIC”",
                text: "Values in the deque only fall from front to back, so the front is always the maximum.",
                tone: "idea",
            },
        },
        {
            title: "Slide",
            short: "Slide",
            kind: "step",
            frame: at(frame => frame.phase === "push" && frame.index === 3),
            body: (
                <p>
                    The window moves on to 2, 5, 1. 1 is smaller than 5, so it waits behind it. The
                    front, 5, is still inside the window and still the maximum.
                </p>
            ),
        },
        {
            title: "Out of the back",
            short: "Drop 1",
            kind: "step",
            frame: at(frame => frame.phase === "pop-back" && frame.index === 4),
            body: (
                <p>
                    3 arrives and beats 1, so 1 leaves from the back. Later, 6 beats everything. A
                    front that slides out of the window would leave from the front instead.
                </p>
            ),
        },
        {
            title: "One pass",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "candidates",
            body: (
                <p>
                    The maxima are 5, 5, 5, 6. Each index enters the deque once and leaves at most
                    once, so the whole row takes <strong>O(n)</strong>, whatever the window size.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(n) time, and at most k candidates in memory.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
