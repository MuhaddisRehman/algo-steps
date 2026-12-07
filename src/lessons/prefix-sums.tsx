import type { ReactNode } from "react";
import type { Lesson, SimulationProps } from "./types";
import type { RowCell } from "../components/iso/block-row";

import { project } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { slotX } from "../components/iso/layout";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";

type Range = [number, number];

type Input = { values: number[]; walk: Range; queries: Range[] };

type Phase = "start" | "walk" | "build" | "built" | "query" | "done";

type Frame = {
    phase: Phase;
    /** Running totals filled in so far: totals[i] = values[0] + ... + values[i]. */
    totals: (number | null)[];
    focus: number | null;
    range: Range | null;
    /** Running totals read by the current query. */
    used: number[];
    answer: number | null;
    additions: number;
};

const GAP = 1.2;
const VALUES_Y = 3.6;

function makeFrames({ values, walk, queries }: Input): Frame[] {
    const totals: (number | null)[] = values.map(() => null);
    const frames: Frame[] = [];
    let additions = 0;
    const add = (phase: Phase, extra: Partial<Frame> = {}) =>
        frames.push({
            phase,
            totals: [...totals],
            focus: null,
            range: null,
            used: [],
            answer: null,
            additions,
            ...extra,
        });

    add("start");
    // the slow way: add the stretch value by value
    let sum = 0;
    for (let index = walk[0]; index <= walk[1]; index += 1) {
        sum += values[index];
        additions += 1;
        add("walk", { focus: index, range: walk, answer: sum });
    }
    additions = 0;
    // one pass of running totals
    let running = 0;
    values.forEach((value, index) => {
        running += value;
        totals[index] = running;
        additions += 1;
        add(index === values.length - 1 ? "built" : "build", { focus: index });
    });
    for (const [left, right] of queries) {
        const before = left > 0 ? (totals[left - 1] ?? 0) : 0;
        const used = left > 0 ? [right, left - 1] : [right];
        add("query", { range: [left, right], used, answer: (totals[right] ?? 0) - before });
    }
    add("done");
    return frames;
}

function Shifted({ y, children }: { y: number; children: ReactNode }) {
    const [x, shiftY] = project(0, y, 0);
    return <g style={{ transform: `translate(${x}px, ${shiftY}px)` }}>{children}</g>;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { range } = frame;
    const isInRange = (index: number) => range !== null && index >= range[0] && index <= range[1];
    const totals: RowCell[] = frame.totals.map((total, index) => {
        if (total === null) return { label: "", tone: "ghost" };
        let tone: RowCell["tone"] = "plain";
        if (index === frame.focus) tone = "hot";
        if (frame.used.includes(index)) tone = index === frame.used[0] ? "good" : "dark";
        return { label: total, tone, isLifted: frame.used.includes(index) };
    });
    const values: RowCell[] = input.values.map((value, index) => {
        let tone: RowCell["tone"] = isInRange(index) ? "tint" : "plain";
        if (frame.phase === "walk" && index === frame.focus) tone = "hot";
        if ((frame.phase === "build" || frame.phase === "built") && index === frame.focus)
            tone = "tint";
        return { label: value, tone };
    });
    const last = slotX(input.values.length - 1, GAP);
    let text = "";
    if (frame.phase === "walk") text = `adding: ${frame.answer}`;
    if (frame.phase === "query" && range) {
        const right = frame.totals[range[1]];
        text =
            range[0] > 0
                ? `${right} − ${frame.totals[range[0] - 1]} = ${frame.answer}`
                : `${right} = ${frame.answer}`;
    }
    const tagX = range ? (slotX(range[0], GAP) + slotX(range[1], GAP)) / 2 + 0.5 : last / 2;

    return (
        <Stage label="Values and their running totals" caption="totals[i] = sum of values[0..i]">
            <BlockRow cells={totals} gap={GAP} range={frame.phase === "query" ? range : null} />
            <FloorText at={[-1.6, 0.5, 0]} text="running totals" size={13} />
            <Shifted y={VALUES_Y}>
                <BlockRow cells={values} gap={GAP} range={frame.phase === "walk" ? range : null} />
                <FloorText at={[-1.3, 0.5, 0]} text="values" size={13} />
            </Shifted>
            {text ? (
                <Tag
                    at={[tagX, frame.phase === "walk" ? VALUES_Y + 0.5 : 0.5, SHELF.height + 1.9]}
                    text={text}
                    offset={[0, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const { range } = frame;
    const direct = range ? input.values.slice(range[0], range[1] + 1) : [];
    return (
        <SidePanel title="Check it" isHighlighted={panel === "check"}>
            {range ? (
                <>
                    <StatRow
                        label={`Sum of ${range[0]}..${range[1]}`}
                        hint={direct.join(" + ")}
                        value={direct.reduce((total, value) => total + value, 0)}
                    />
                    {frame.phase === "query" ? (
                        <StatRow
                            label="From the totals"
                            hint={
                                range[0] > 0
                                    ? `totals[${range[1]}] − totals[${range[0] - 1}]`
                                    : `totals[${range[1]}]`
                            }
                            value={frame.answer}
                            isActive
                            tickOn={frame.answer ?? undefined}
                        />
                    ) : null}
                </>
            ) : (
                <p className="muted">Pick a stretch and compare the two ways of adding it up.</p>
            )}
            <StatRow
                label="Additions"
                hint={frame.phase === "query" ? "per query: none" : undefined}
                value={frame.additions}
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    walk: [],
    build: [2, 3],
    built: [2, 3],
    query: [4, 6],
    done: [],
};

const DEFAULT_INPUT: Input = {
    values: [3, 1, 4, 1, 5, 9],
    walk: [1, 4],
    queries: [
        [1, 4],
        [3, 5],
        [0, 2],
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "prefix-sums");

export const prefixSums: Lesson<Input, Frame> = {
    id: "prefix-sums",
    pseudocode: [
        "build(a):",
        "    for i from 0 to n - 1:",
        "        totals[i] = totals[i - 1] + a[i]",
        "range_sum(left, right):",
        "    if left == 0: return totals[right]",
        "    return totals[right] - totals[left - 1]",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Adding up a stretch",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.phase === "walk" && frame.focus === 4),
            panel: "check",
            body: (
                <p>
                    What is the total of slots 1 to 4? Walking along and adding works: 1 + 4 + 1 + 5
                    = 11. But every new question walks again.
                </p>
            ),
            note: { label: "COST", text: "Each question costs up to n additions.", tone: "scale" },
        },
        {
            title: "Keep a running total",
            short: "Build",
            kind: "step",
            badge: "Build",
            frame: at(frame => frame.phase === "built"),
            body: (
                <p>
                    Walk the values once and write down the total so far under each one. Each entry
                    is the one before it plus one value: 3, 4, 8, 9, 14, 23.
                </p>
            ),
            note: {
                label: "READ IT AS",
                text: "totals[4] = 14 means the first five values add up to 14.",
            },
        },
        {
            title: "One subtraction",
            short: "Query",
            kind: "step",
            badge: "Query",
            frame: at(frame => frame.phase === "query" && frame.range?.[0] === 1),
            panel: "check",
            body: (
                <p>
                    totals[4] covers slots 0 to 4. totals[0] covers slot 0 alone. Take one from the
                    other and only slots 1 to 4 are left: 14 − 3 = <strong>11</strong>.
                </p>
            ),
            note: { label: "NOTICE", text: "Same answer as the walk, with no adding at all." },
        },
        {
            title: "Any stretch",
            short: "Again",
            kind: "step",
            badge: "Query",
            frame: at(frame => frame.phase === "query" && frame.range?.[0] === 3),
            body: (
                <p>
                    Slots 3 to 5: totals[5] − totals[2] = 23 − 8 = 15. Any stretch, long or short,
                    is two lookups and one subtraction.
                </p>
            ),
            note: { label: "COST", text: "O(1) per question after an O(n) build.", tone: "scale" },
        },
        {
            title: "From the start",
            short: "Edge",
            kind: "step",
            badge: "Query",
            frame: at(frame => frame.phase === "query" && frame.range?.[0] === 0),
            body: (
                <p>
                    Slots 0 to 2 have nothing before them to subtract. The answer is just totals[2]
                    = 8.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: "totals[left − 1] does not exist when left is 0. Many people add a 0 at the front to avoid the special case.",
                tone: "warn",
            },
        },
        {
            title: "What you trade",
            short: "Recap",
            kind: "result",
            badge: "Recap",
            frame: TOUR.length - 1,
            body: (
                <p>
                    One extra row of memory and one pass up front buy instant range totals. It only
                    pays off if the values stay the same between questions.
                </p>
            ),
            note: {
                label: "RULE OF THUMB",
                text: "Many range questions on data that does not change: build prefix sums first.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame =>
        frame.phase === "query" && frame.range?.[0] === 0 ? [4, 5] : PHASE_LINES[frame.phase],
    Scene,
    Side,
};
