import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Input = { values: number[] };

type Phase = "start" | "arrive" | "pop" | "push" | "done";

type Frame = {
    /** Index of the value being read. */
    index: number;
    /** Indexes still waiting for a bigger value, bottom first. */
    stack: number[];
    answers: (number | null)[];
    phase: Phase;
    /** Index answered by this frame's pop. */
    popped: number | null;
};

const GAP = 1.2;
const STACK_X = -3.2;
const LAYER = 1.02;
const BASE = 0.3;

function makeFrames({ values }: Input): Frame[] {
    const stack: number[] = [];
    const answers: (number | null)[] = values.map(() => null);
    const frames: Frame[] = [];
    const add = (phase: Phase, index: number, popped: number | null = null) =>
        frames.push({ index, stack: [...stack], answers: [...answers], phase, popped });

    add("start", -1);
    values.forEach((value, index) => {
        if (stack.length > 0) add("arrive", index);
        while (stack.length > 0 && values[stack[stack.length - 1]] < value) {
            const waiting = stack.pop() as number;
            answers[waiting] = value;
            add("pop", index, waiting);
        }
        stack.push(index);
        add("push", index);
    });
    add("done", values.length);
    return frames;
}

function statusText(input: Input, frame: Frame): string {
    const value = input.values[frame.index];
    if (frame.phase === "arrive") {
        const top = input.values[frame.stack[frame.stack.length - 1]];
        return top < value ? `${value} > top ${top}` : `${value} ≤ top ${top}: wait`;
    }
    if (frame.phase === "pop" && frame.popped !== null)
        return `next greater of ${input.values[frame.popped]} is ${value}`;
    if (frame.phase === "push") return `push ${value}: it waits`;
    if (frame.phase === "done") return "the rest have no bigger value";
    return "for each value: the next bigger one to its right";
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const height = BASE + frame.stack.length * LAYER;
    return (
        <Stage label="Next greater element with a stack" caption="the stack keeps values falling">
            <Block
                x={STACK_X - 0.3}
                y={-0.3}
                w={1.6}
                d={1.6}
                h={BASE}
                tone="dark"
                label="WAITING"
                labelFace="left"
                labelSize={8}
                isStatic
            />
            {frame.stack.map((index, level) => (
                <Block
                    key={`stack-${index}`}
                    x={STACK_X}
                    y={0}
                    z={BASE + level * LAYER}
                    label={input.values[index]}
                    labelFace="left"
                    labelSize={22}
                    tone={level === frame.stack.length - 1 ? "tint" : "plain"}
                />
            ))}
            {frame.stack.length > 0 ? (
                <Tag at={[STACK_X + 0.5, 0.5, height]} text="top" offset={[-50, -30]} />
            ) : null}
            {input.values.map((value, index) => {
                const answer = frame.answers[index];
                let tone: BlockTone = "plain";
                if (answer !== null) tone = "good";
                if (index === frame.popped) tone = "hot";
                if (index === frame.index) tone = "dark";
                if (frame.phase === "done" && answer === null) tone = "faded";
                return (
                    <Block
                        key={`value-${index}`}
                        x={index * GAP}
                        y={0}
                        z={index === frame.index ? 0.4 : 0}
                        h={0.9}
                        label={value}
                        tone={tone}
                    />
                );
            })}
            {input.values.map((_, index) => {
                const answer = frame.answers[index];
                const text =
                    answer === null ? (frame.phase === "done" ? "none" : "?") : `→ ${answer}`;
                return (
                    <FloorText
                        key={`answer-${index}`}
                        at={[index * GAP + 0.5, 1.7, 0]}
                        text={text}
                        size={13}
                        isAccent={index === frame.popped}
                    />
                );
            })}
            <Tag
                at={[Math.max(frame.index, 0) * GAP + 0.5, 0.5, 1.3]}
                text={statusText(input, frame)}
                offset={[0, -90]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel
            title="Where it has got to"
            badge={`${frame.answers.filter(answer => answer !== null).length} answered`}
            isHighlighted={panel === "progress"}
        >
            <CellRow
                label="Next greater"
                cells={input.values.map((value, index) => {
                    const answer = frame.answers[index];
                    let state: CellState | null = answer === null ? null : "good";
                    if (index === frame.popped) state = "hot";
                    return { label: `${value}→${answer ?? "?"}`, state };
                })}
            />
            <p className="muted" style={{ marginTop: 8 }}>
                Waiting, bottom → top:
            </p>
            <CellRow
                label="Stack"
                cells={frame.stack.map(index => ({ label: input.values[index], state: "live" }))}
                emptyLabel="empty"
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1, 2, 3],
    arrive: [4, 5],
    pop: [5, 6],
    push: [7],
    done: [8],
};

const DEFAULT_INPUT: Input = { values: [5, 3, 2, 6, 4, 8] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "monotonic-stack");

export const monotonicStack: Lesson<Input, Frame> = {
    id: "monotonic-stack",
    pseudocode: [
        "next_greater(a):",
        "    answer = [none] * n",
        "    stack = []   # indexes still waiting",
        "    for i in 0 .. n - 1:",
        "        while stack and a[top] < a[i]:",
        "            answer[pop()] = a[i]",
        "        push i",
        "    return answer",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Next greater",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    For each value, find the first bigger value to its right. Checking everything to
                    the right of every value costs O(n²).
                </p>
            ),
            note: {
                label: "THE IDEA",
                text: "Values that have no answer yet wait on a stack until a bigger one shows up.",
                tone: "idea",
            },
        },
        {
            title: "Wait on the stack",
            short: "Push 5",
            kind: "step",
            badge: "Push",
            frame: at(frame => frame.phase === "push" && frame.index === 0),
            body: (
                <p>
                    5 has nothing to compare with yet, so it is pushed. It waits for something
                    bigger.
                </p>
            ),
        },
        {
            title: "Smaller ones wait",
            short: "Push 3, 2",
            kind: "step",
            badge: "Push",
            frame: at(frame => frame.phase === "push" && frame.index === 2),
            panel: "progress",
            body: (
                <p>
                    3 is not bigger than 5, so 5 keeps waiting and 3 joins it. The same happens with
                    2. Three values now wait.
                </p>
            ),
        },
        {
            title: "Always in order",
            short: "Invariant",
            kind: "concept",
            badge: "Invariant",
            frame: at(frame => frame.phase === "arrive" && frame.index === 3),
            body: (
                <p>
                    Read from bottom to top, the waiting values only fall: 5, 3, 2. So the smallest
                    one is always on top, and a new value only has to look there.
                </p>
            ),
            note: {
                label: "NOTICE",
                text: "This ordering is why it is called a monotonic stack.",
            },
        },
        {
            title: "A bigger one arrives",
            short: "Pop",
            kind: "step",
            badge: "Pop",
            frame: at(frame => frame.phase === "pop" && frame.popped === 0),
            body: (
                <p>
                    6 is bigger than the top, 2: that answers 2. Pop. It is also bigger than 3, then
                    5: pop, pop. One arrival answered three values.
                </p>
            ),
        },
        {
            title: "And a smaller one",
            short: "Push 4",
            kind: "step",
            badge: "Push",
            frame: at(frame => frame.phase === "push" && frame.index === 4),
            body: <p>6 was pushed after the pops. 4 is smaller than 6, so it waits on top.</p>,
        },
        {
            title: "Clear it again",
            short: "Pop",
            kind: "step",
            badge: "Pop",
            frame: at(frame => frame.phase === "pop" && frame.index === 5 && frame.popped === 3),
            body: (
                <p>
                    8 beats 4 and then 6, so both are answered and popped. The stack empties, then 8
                    is pushed.
                </p>
            ),
        },
        {
            title: "One pass",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "progress",
            body: (
                <p>
                    Whatever is still waiting at the end, here 8, has no bigger value. Each index is
                    pushed once and popped at most once, so the whole job is <strong>O(n)</strong>.
                </p>
            ),
            note: {
                label: "WHERE YOU MEET IT",
                text: "Stock spans, daily temperatures, and the largest rectangle in a histogram.",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
