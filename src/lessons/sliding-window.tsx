import type { Lesson, SimulationProps } from "./types";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { slotX } from "../components/iso/layout";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { values: number[]; width: number };

type Phase = "start" | "first" | "slide" | "done";

type Frame = {
    phase: Phase;
    left: number;
    sum: number;
    best: number;
    bestLeft: number;
    /** Index that just left the window and index that just entered it. */
    leaving: number | null;
    entering: number | null;
    sums: number[];
    /** Additions and subtractions done so far. */
    operations: number;
};

const GAP = 1.2;

function makeFrames({ values, width }: Input): Frame[] {
    const frames: Frame[] = [];
    let sum = 0;
    let operations = 0;
    const sums: number[] = [];
    let best = -Infinity;
    let bestLeft = 0;
    const add = (phase: Phase, left: number, leaving: number | null, entering: number | null) =>
        frames.push({
            phase,
            left,
            sum,
            best,
            bestLeft,
            leaving,
            entering,
            sums: [...sums],
            operations,
        });

    add("start", 0, null, null);
    for (let index = 0; index < width; index += 1) {
        sum += values[index];
        operations += 1;
    }
    sums.push(sum);
    best = sum;
    add("first", 0, null, null);
    for (let right = width; right < values.length; right += 1) {
        const left = right - width + 1;
        // one value leaves on the left, one enters on the right
        sum += values[right] - values[left - 1];
        operations += 2;
        sums.push(sum);
        if (sum > best) {
            best = sum;
            bestLeft = left;
        }
        add("slide", left, left - 1, right);
    }
    add("done", bestLeft, null, null);
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { values, width } = input;
    const isStart = frame.phase === "start";
    const right = frame.left + width - 1;
    const cells: RowCell[] = values.map((value, index) => {
        const isInside = !isStart && index >= frame.left && index <= right;
        let tone: RowCell["tone"] = isInside ? "tint" : "plain";
        if (index === frame.entering) tone = "hot";
        if (index === frame.leaving) tone = "faded";
        if (frame.phase === "done" && isInside) tone = "good";
        return { label: value, tone, isLifted: index === frame.entering };
    });
    const middle = (slotX(frame.left, GAP) + slotX(right, GAP)) / 2 + 0.5;
    let text = `sum = ${frame.sum}`;
    if (frame.phase === "slide" && frame.leaving !== null && frame.entering !== null)
        text = `${frame.sum} = −${values[frame.leaving]} +${values[frame.entering]}`;
    if (frame.phase === "done") text = `best = ${frame.best}`;

    return (
        <Stage label={`The best run of ${width} values in a row`} caption={`window of ${width}`}>
            <BlockRow cells={cells} gap={GAP} range={isStart ? null : [frame.left, right]} />
            {isStart ? null : (
                <Tag
                    at={[middle, 0.5, SHELF.height + 1.9]}
                    text={text}
                    offset={[0, -60]}
                    isAccent
                />
            )}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const windows = input.values.length - input.width + 1;
    const restart = windows * input.width;
    return (
        <>
            <SidePanel
                title="Window sums"
                badge={countLabel(frame.sums.length, "window")}
                isHighlighted={panel === "sums"}
            >
                <CellRow
                    cells={frame.sums.map((sum, index) => ({
                        label: sum,
                        state: [
                            index === frame.bestLeft && "good",
                            index === frame.sums.length - 1 && frame.phase !== "done" && "hot",
                        ],
                    }))}
                    emptyLabel="none yet"
                />
                <StatRow
                    label="Best so far"
                    value={frame.sums.length ? frame.best : "–"}
                    tickOn={frame.best}
                    isActive
                />
            </SidePanel>
            <SidePanel title="Work compared" isHighlighted={panel === "cost"}>
                <StatRow
                    label="Sliding"
                    hint="add one, drop one"
                    value={frame.operations}
                    tickOn={frame.operations}
                    isActive
                />
                <StatRow
                    label="Re-adding each window"
                    hint={`${windows} × ${input.width}`}
                    value={restart}
                />
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    first: [2, 3],
    slide: [4, 5, 6],
    done: [7],
};

const DEFAULT_INPUT: Input = { values: [4, 2, 7, 1, 8, 3, 6], width: 3 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "sliding-window");

export const slidingWindow: Lesson<Input, Frame> = {
    id: "sliding-window",
    pseudocode: [
        "best_window(a, k):",
        "    total = a[0] + ... + a[k - 1]",
        "    best = total",
        "    for right from k to n - 1:",
        "        total = total + a[right] - a[right - k]",
        "        best = max(best, total)",
        "    return best",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Best run of three",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    Which three neighbouring values have the biggest total? Adding up every run of
                    three from scratch repeats most of the work.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A frame three blocks wide that slides along the shelf.",
                tone: "idea",
            },
        },
        {
            title: "The first window",
            short: "First",
            kind: "step",
            badge: "Start",
            frame: at(frame => frame.phase === "first"),
            panel: "sums",
            body: (
                <p>
                    Add the first three values once: 4 + 2 + 7 = <strong>13</strong>. That is the
                    best so far.
                </p>
            ),
        },
        {
            title: "Slide, don’t start over",
            short: "Slide",
            kind: "step",
            badge: "Slide",
            frame: at(frame => frame.phase === "slide" && frame.left === 1),
            body: (
                <p>
                    Move the window one step right. 4 drops out and 1 comes in, so the new total is
                    13 − 4 + 1 = 10. The 2 and 7 in the middle are not added again.
                </p>
            ),
            note: { label: "NOTICE", text: "Each slide costs one subtraction and one addition." },
        },
        {
            title: "Keep the best",
            short: "Best",
            kind: "step",
            badge: "Slide",
            frame: at(frame => frame.phase === "slide" && frame.left === 2),
            body: (
                <p>
                    Next 2 leaves and 8 enters: 10 − 2 + 8 = 16. That beats 13, so it becomes the
                    new <code>best</code>.
                </p>
            ),
        },
        {
            title: "To the end",
            short: "End",
            kind: "step",
            badge: "Slide",
            frame: at(
                frame =>
                    frame.phase === "slide" && frame.entering === DEFAULT_INPUT.values.length - 1
            ),
            body: (
                <p>
                    Two more slides give 12 and then 17, which is the new best. The right edge
                    reached the last value, so we stop. The answer is 8 + 3 + 6 = 17.
                </p>
            ),
        },
        {
            title: "Why it is fast",
            short: "Cost",
            kind: "cost",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    Every value enters the window once and leaves once, so the whole scan is{" "}
                    <strong>O(n)</strong>. Re-adding each window would cost O(n × k).
                </p>
            ),
            note: {
                label: "ELSEWHERE",
                text: "Windows that grow and shrink find the longest run with no repeats, or the shortest one over a target.",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
