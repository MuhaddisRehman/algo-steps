import type { Lesson, SimulationProps } from "./types";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { slotX } from "../components/iso/layout";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { values: number[] };

type Phase = "start" | "extend" | "restart" | "done";

type Frame = {
    phase: Phase;
    index: number;
    /** Total of the best stretch that ends here, and where that stretch starts. */
    run: number;
    runStart: number;
    best: number;
    bestRange: [number, number];
};

const GAP = 1.2;

function signed(value: number): string {
    return value < 0 ? `−${-value}` : String(value);
}

function makeFrames({ values }: Input): Frame[] {
    const frames: Frame[] = [];
    let run = 0;
    let runStart = 0;
    let best = -Infinity;
    let bestRange: [number, number] = [0, 0];
    const add = (phase: Phase, index: number) =>
        frames.push({ phase, index, run, runStart, best, bestRange: [...bestRange] });

    add("start", -1);
    values.forEach((value, index) => {
        // a run in debt only drags the next value down, so drop it and start here
        const isRestart = index === 0 || run < 0;
        if (isRestart) {
            run = value;
            runStart = index;
        } else run += value;
        if (run > best) {
            best = run;
            bestRange = [runStart, index];
        }
        add(isRestart && index > 0 ? "restart" : "extend", index);
    });
    add("done", values.length - 1);
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const isDone = frame.phase === "done";
    const cells: RowCell[] = input.values.map((value, index) => {
        const isInRun = index >= frame.runStart && index <= frame.index;
        const isInBest = index >= frame.bestRange[0] && index <= frame.bestRange[1];
        let tone: RowCell["tone"] = "plain";
        if (!isDone && isInRun) tone = "tint";
        if (!isDone && index === frame.index) tone = frame.run < 0 ? "dark" : "hot";
        if (isDone) tone = isInBest ? "good" : "faded";
        return { label: signed(value), tone, isLifted: !isDone && index === frame.index };
    });
    const range: [number, number] | null = isDone
        ? frame.bestRange
        : frame.index >= 0
          ? [frame.runStart, frame.index]
          : null;
    const hereX = slotX(Math.max(frame.index, 0), GAP) + 0.5;
    const bestX = (slotX(frame.bestRange[0], GAP) + slotX(frame.bestRange[1], GAP)) / 2 + 0.5;

    return (
        <Stage label="Finding the stretch with the largest total" caption="one pass, left to right">
            <BlockRow cells={cells} gap={GAP} range={range} />
            {frame.index >= 0 && !isDone ? (
                <Tag
                    at={[hereX, 0.5, SHELF.height + 1.9]}
                    text={
                        frame.run < 0 ? `here: ${signed(frame.run)}, in debt` : `here: ${frame.run}`
                    }
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
            {isDone ? (
                <Tag
                    at={[bestX, 0.5, SHELF.height + 1]}
                    text={`best = ${frame.best}`}
                    offset={[0, -70]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const hasStarted = frame.index >= 0;
    return (
        <SidePanel title="Totals" isHighlighted={panel === "totals"}>
            <StatRow
                label="Run ending here"
                hint={hasStarted ? `slots ${frame.runStart}..${frame.index}` : undefined}
                value={hasStarted ? signed(frame.run) : "–"}
                tickOn={frame.run}
                isActive={frame.phase !== "done"}
            />
            <StatRow
                label="Best so far"
                hint={hasStarted ? `slots ${frame.bestRange[0]}..${frame.bestRange[1]}` : undefined}
                value={hasStarted ? signed(frame.best) : "–"}
                tickOn={frame.best}
                isActive={frame.phase === "done"}
            />
            <p className="muted">A run below zero is dropped: starting fresh is always better.</p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1, 2],
    extend: [3, 4, 5],
    restart: [3, 4, 5],
    done: [6],
};

const DEFAULT_INPUT: Input = { values: [3, -4, 5, -2, 4, -6, 1] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "maximum-subarray");

export const maximumSubarray: Lesson<Input, Frame> = {
    id: "maximum-subarray",
    pseudocode: [
        "max_subarray(a):",
        "    run = 0, best = -infinity",
        "    for value in a:",
        "        run = max(value, run + value)",
        "        best = max(best, run)",
        "    return best",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "The best stretch",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    Which unbroken stretch of these numbers has the biggest total? There are about
                    n²/2 stretches. Checking them all is slow, and we can do it in one pass.
                </p>
            ),
        },
        {
            title: "Keep a running total",
            short: "Run",
            kind: "step",
            frame: at(frame => frame.index === 0),
            panel: "totals",
            body: (
                <p>
                    Walk left to right and keep <code>run</code>: the best total of a stretch that
                    ends at the current slot. Also keep <code>best</code>, the largest run seen. At
                    slot 0 both are 3.
                </p>
            ),
        },
        {
            title: "Drop a run in debt",
            short: "In debt",
            kind: "step",
            frame: at(frame => frame.index === 1),
            body: (
                <p>
                    Adding −4 makes the run −1. A stretch that sums to less than zero can only make
                    whatever comes next smaller.
                </p>
            ),
            note: {
                label: "THE WHOLE TRICK",
                text: "If the run so far is negative, throw it away and start again at the next value.",
                tone: "idea",
            },
        },
        {
            title: "Start afresh",
            short: "Restart",
            kind: "step",
            frame: at(frame => frame.phase === "restart"),
            body: <p>So at 5 the run restarts: 5 alone beats −1 + 5. It is also a new best.</p>,
        },
        {
            title: "A dip can be worth it",
            short: "Dip",
            kind: "step",
            frame: at(frame => frame.index === 4),
            body: (
                <p>
                    −2 lowers the run to 3, but it stays above zero, so we keep it. Then 4 lifts it
                    to <strong>7</strong>: 5 − 2 + 4 beats 5 alone.
                </p>
            ),
        },
        {
            title: "One pass",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    The rest never beats 7. The best stretch is slots 2 to 4: 5, −2, 4. This is{" "}
                    <strong>Kadane's algorithm</strong>.
                </p>
            ),
            note: {
                label: "COST",
                text: "One look per value: O(n) time and O(1) memory.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
