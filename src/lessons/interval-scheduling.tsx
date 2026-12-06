import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { SidePanel } from "../components/side-panel";
import { FloorEdge } from "../components/iso/floor-edge";
import { FloorText } from "../components/iso/floor-text";
import { ChartIcon, LayersIcon } from "../components/icons";

type Meeting = { name: string; start: number; end: number };

type Input = { meetings: Meeting[] };

type Phase = "start" | "sorted" | "take" | "skip" | "done";

type Frame = {
    order: string[];
    phase: Phase;
    current: string | null;
    taken: string[];
    skipped: string[];
    lastEnd: number;
};

const HOUR = 0.8;
const ROW = 1.15;
const HOURS = 12;

function makeFrames({ meetings }: Input): Frame[] {
    const frames: Frame[] = [];
    let order = meetings.map(meeting => meeting.name);
    const taken: string[] = [];
    const skipped: string[] = [];
    let lastEnd = 0;
    const add = (phase: Phase, current: string | null) =>
        frames.push({
            order: [...order],
            phase,
            current,
            taken: [...taken],
            skipped: [...skipped],
            lastEnd,
        });

    add("start", null);
    const sorted = [...meetings].sort((a, b) => a.end - b.end);
    order = sorted.map(meeting => meeting.name);
    add("sorted", null);
    for (const meeting of sorted) {
        if (meeting.start >= lastEnd) {
            taken.push(meeting.name);
            lastEnd = meeting.end;
            add("take", meeting.name);
        } else {
            skipped.push(meeting.name);
            add("skip", meeting.name);
        }
    }
    add("done", null);
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const rows = input.meetings.length;
    const view = viewFor(
        [{ x: -1.6, y: -0.4, z: 0, w: HOURS * HOUR + 1.8, d: rows * ROW + 1.6, h: 1.2 }],
        40,
        20
    );
    const byName = new Map(input.meetings.map(meeting => [meeting.name, meeting]));

    return (
        <Stage view={view} label="Meetings on a timeline" caption="pick by earliest finish">
            {Array.from({ length: HOURS / 2 + 1 }, (_, step) => (
                <FloorText
                    key={`hour-${step}`}
                    at={[step * 2 * HOUR, rows * ROW + 0.6, 0]}
                    text={String(step * 2)}
                    size={12}
                />
            ))}
            {frame.phase !== "start" && frame.phase !== "sorted" ? (
                <FloorEdge
                    from={[frame.lastEnd * HOUR, -0.3, 0]}
                    to={[frame.lastEnd * HOUR, rows * ROW + 0.2, 0]}
                    isActive
                />
            ) : null}
            {frame.order.map((name, row) => {
                const meeting = byName.get(name) as Meeting;
                const isTaken = frame.taken.includes(name);
                const isSkipped = frame.skipped.includes(name);
                let tone: BlockTone = "plain";
                if (isTaken) tone = "good";
                if (isSkipped) tone = "faded";
                if (frame.current === name) tone = isTaken ? "hot" : "dark";
                return (
                    <Block
                        key={name}
                        x={meeting.start * HOUR}
                        y={row * ROW}
                        z={isSkipped ? 0.6 : 0}
                        w={(meeting.end - meeting.start) * HOUR}
                        d={0.8}
                        h={0.45}
                        label={name}
                        labelSize={14}
                        tone={tone}
                        enterDelay={row * 50}
                    />
                );
            })}
            {frame.current ? (
                <Tag
                    at={[
                        (byName.get(frame.current) as Meeting).end * HOUR,
                        frame.order.indexOf(frame.current) * ROW + 0.4,
                        0.5,
                    ]}
                    text={
                        frame.phase === "take"
                            ? `${frame.current}: free, take it`
                            : `${frame.current}: overlaps, skip`
                    }
                    offset={[60, -50]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const byName = new Map(input.meetings.map(meeting => [meeting.name, meeting]));
    return (
        <>
            <SidePanel
                title="Booked"
                badge={`${frame.taken.length} kept`}
                icon={<LayersIcon size={15} />}
                isHighlighted={panel === "booked"}
            >
                <div className="cells">
                    {frame.taken.length === 0 ? <span className="cell is-dead">none</span> : null}
                    {frame.taken.map(name => (
                        <span
                            key={name}
                            className={`cell ${frame.current === name ? "is-hot" : "is-good"}`}
                        >
                            {name}
                        </span>
                    ))}
                </div>
                <p className="muted" style={{ marginTop: 8 }}>
                    Room free from {frame.lastEnd}:00
                </p>
            </SidePanel>
            <SidePanel
                title="Sorted by finish"
                icon={<ChartIcon size={15} />}
                isHighlighted={panel === "order"}
            >
                {frame.order.map(name => {
                    const meeting = byName.get(name) as Meeting;
                    return (
                        <div
                            key={name}
                            className={`stat-row${frame.current === name ? " is-active" : ""}`}
                        >
                            <span>
                                {name}
                                <small>
                                    {meeting.start}–{meeting.end}
                                </small>
                            </span>
                            <span className="stat-value">
                                {frame.taken.includes(name)
                                    ? "kept"
                                    : frame.skipped.includes(name)
                                      ? "skip"
                                      : ""}
                            </span>
                        </div>
                    );
                })}
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    sorted: [1],
    take: [3, 4, 5],
    skip: [3, 4],
    done: [6],
};

export const intervalScheduling: Lesson<Input, Frame> = {
    id: "interval-scheduling",
    pseudocode: [
        "sort meetings by end time",
        "free_from = 0",
        "for meeting in meetings:",
        "    if meeting.start >= free_from:",
        "        keep meeting; free_from = meeting.end",
        "return kept",
    ],
    input: {
        meetings: [
            { name: "C", start: 0, end: 6 },
            { name: "E", start: 3, end: 9 },
            { name: "A", start: 1, end: 4 },
            { name: "G", start: 6, end: 10 },
            { name: "B", start: 3, end: 5 },
            { name: "H", start: 8, end: 11 },
            { name: "D", start: 5, end: 7 },
            { name: "F", start: 5, end: 9 },
        ],
    },
    makeFrames,
    steps: [
        {
            title: "One room, many requests",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Eight meetings want the same room. They cannot overlap. How many can you fit in
                    one day?
                </p>
            ),
        },
        {
            title: "Greedy: finish first",
            short: "Sort",
            kind: "idea",
            frame: 1,
            panel: "order",
            body: (
                <p>
                    Sort the meetings by when they <strong>end</strong>. The meeting that ends
                    earliest leaves the most time for everything else.
                </p>
            ),
            note: {
                label: "NOTICE",
                text: "Sorting by start time or by length looks reasonable but can lose.",
            },
        },
        {
            title: "Take the earliest finish",
            short: "Take A",
            kind: "step",
            frame: 2,
            body: (
                <p>
                    A ends at 4, before every other meeting. Keep it. The room is now busy until 4.
                </p>
            ),
        },
        {
            title: "Skip what overlaps",
            short: "Skip",
            kind: "step",
            frame: 3,
            body: (
                <p>
                    B starts at 3, before A finishes, so it is skipped. Once skipped, a meeting is
                    never looked at again.
                </p>
            ),
        },
        {
            title: "Keep going down the list",
            short: "Take D",
            kind: "step",
            frame: 5,
            panel: "booked",
            body: <p>C overlaps too. D starts at 5, after A ended, so it is kept. Busy until 7.</p>,
        },
        {
            title: "Three meetings, the most possible",
            short: "Done",
            kind: "result",
            frame: 10,
            body: (
                <p>
                    A, D and H. No schedule can fit four. One sort and one pass:{" "}
                    <strong>O(n log n)</strong>.
                </p>
            ),
            note: {
                label: "WHY IT WORKS",
                text: "Any best schedule can swap its first meeting for the earliest finisher without losing a slot.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
