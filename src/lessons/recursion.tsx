import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Input = { n: number; capacity: number; hasBaseCase: boolean };

type Phase = "call" | "base" | "return" | "done" | "overflow";

type Call = { n: number };

type Frame = {
    stack: Call[];
    phase: Phase;
    /** Value handed back on a return step. */
    returned: number | null;
    hasBaseCase: boolean;
};

const CALL_W = 2.6;
const CALL_D = 1.4;
const CALL_H = 0.55;
const LAYER = 0.62;

function makeFrames({ n, capacity, hasBaseCase }: Input): Frame[] {
    const stack: Call[] = [];
    const frames: Frame[] = [];
    const add = (phase: Phase, returned: number | null = null) =>
        frames.push({ stack: stack.map(call => ({ ...call })), phase, returned, hasBaseCase });

    // returns null when the stack runs out of room
    const factorial = (value: number): number | null => {
        stack.push({ n: value });
        if (stack.length > capacity + 1) {
            add("overflow");
            return null;
        }
        if (hasBaseCase && value <= 1) {
            add("base", 1);
            stack.pop();
            return 1;
        }
        add("call");
        const rest = factorial(value - 1);
        if (rest === null) return null;
        const result = value * rest;
        add("return", result);
        stack.pop();
        return result;
    };

    const answer = factorial(n);
    if (answer !== null) add("done", answer);
    return frames;
}

function callName(n: number): string {
    return `fact(${n < 0 ? `−${-n}` : n})`;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const top = frame.stack.length - 1;
    const isOverflow = frame.phase === "overflow";
    const toneFor = (index: number): BlockTone => {
        if (index >= input.capacity) return "hot";
        if (index !== top) return "plain";
        if (frame.phase === "base") return "good";
        if (frame.phase === "return") return "tint";
        return "dark";
    };

    return (
        <Stage
            label="The call stack of a recursive factorial"
            caption="each call waits for the one above it"
        >
            {Array.from({ length: input.capacity }, (_, index) =>
                index >= frame.stack.length ? (
                    <Block
                        key={`room-${index}`}
                        x={0}
                        y={0}
                        z={index * LAYER}
                        w={CALL_W}
                        d={CALL_D}
                        h={CALL_H}
                        tone="ghost"
                        isStatic
                    />
                ) : null
            )}
            {frame.stack.map((call, index) => (
                <Block
                    key={`call-${call.n}`}
                    x={0}
                    y={0}
                    z={index * LAYER}
                    w={CALL_W}
                    d={CALL_D}
                    h={CALL_H}
                    label={callName(call.n)}
                    labelSize={16}
                    tone={toneFor(index)}
                />
            ))}
            {frame.phase === "done" ? (
                <Block
                    key="answer"
                    x={0}
                    y={0}
                    w={CALL_W}
                    d={CALL_D}
                    h={CALL_H}
                    label={`= ${frame.returned}`}
                    tone="good"
                />
            ) : null}
            <FloorText at={[CALL_W / 2, CALL_D + 0.6, 0]} text="CALL STACK" size={13} />
            <Tag
                at={[CALL_W, 0, input.capacity * LAYER]}
                text={`room for ${input.capacity} calls`}
                offset={[70, -20]}
                isAccent={isOverflow}
            />
            {frame.returned !== null && frame.phase !== "done" ? (
                <Tag
                    at={[0, CALL_D / 2, top * LAYER + CALL_H]}
                    text={`${callName(frame.stack[top].n)} returns ${frame.returned}`}
                    offset={[-90, -50]}
                    isAccent
                />
            ) : null}
            {isOverflow ? (
                <Tag
                    at={[0, CALL_D / 2, top * LAYER + CALL_H]}
                    text="stack overflow"
                    offset={[-90, -50]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const waiting = [...frame.stack].reverse();
    return (
        <SidePanel
            title="Who is waiting"
            badge={countLabel(frame.stack.length, "call")}
            isHighlighted={panel === "waiting"}
        >
            {waiting.length === 0 ? (
                <p className="muted">Nobody: every call has returned.</p>
            ) : null}
            {waiting.map((call, index) => {
                const isTop = index === 0;
                let value = `${call.n} × ?`;
                if (isTop && frame.returned !== null) value = String(frame.returned);
                if (isTop && frame.phase === "call") value = "calling…";
                return (
                    <StatRow
                        key={call.n}
                        label={callName(call.n)}
                        hint={isTop ? "running" : `waits for ${callName(call.n - 1)}`}
                        value={value}
                        isActive={isTop}
                    />
                );
            })}
            {frame.phase === "done" ? (
                <StatRow label="answer" value={frame.returned} isActive />
            ) : null}
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    call: [1, 4],
    base: [2, 3],
    return: [5],
    done: [5],
    overflow: [4],
};

const DEFAULT_INPUT: Input = { n: 4, capacity: 4, hasBaseCase: true };
const TOUR = [
    ...makeFrames(DEFAULT_INPUT),
    ...makeFrames({ ...DEFAULT_INPUT, hasBaseCase: false }),
];
const at = frameFinder(TOUR, "recursion");

export const recursion: Lesson<Input, Frame> = {
    id: "recursion",
    pseudocode: [
        "fact(n):",
        "    if n <= 1:",
        "        return 1",
        "    rest = fact(n - 1)",
        "    return n * rest",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    tourFrames: TOUR,
    steps: [
        {
            title: "A function that calls itself",
            short: "The idea",
            kind: "concept",
            frame: at(frame => frame.phase === "call" && frame.stack.length === 1),
            body: (
                <p>
                    4! is 4 × 3!. A <strong>recursive</strong> function uses that: to work out{" "}
                    <code>fact(4)</code> it asks for <code>fact(3)</code>, a smaller copy of the
                    same problem.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A pile of plates: each new call goes on top and must leave before the one under it.",
                tone: "idea",
            },
        },
        {
            title: "Calls pile up",
            short: "Call",
            kind: "step",
            badge: "Call",
            frame: at(frame => frame.phase === "call" && frame.stack.length === 3),
            panel: "waiting",
            body: (
                <p>
                    Each call stops halfway, at <code>fact(n - 1)</code>, and waits. Its own n is
                    kept in its frame on the <strong>call stack</strong>. Three calls are waiting
                    now.
                </p>
            ),
        },
        {
            title: "The base case",
            short: "Base case",
            kind: "step",
            badge: "Base case",
            frame: at(frame => frame.phase === "base"),
            body: (
                <p>
                    <code>fact(1)</code> does not call anyone. It knows the answer straight away: 1.
                    This is the <strong>base case</strong>, and it is what stops the pile from
                    growing.
                </p>
            ),
            note: {
                label: "REMEMBER",
                text: "Every recursive call must move closer to a base case.",
            },
        },
        {
            title: "Handing the answer back",
            short: "Return",
            kind: "step",
            badge: "Return",
            frame: at(frame => frame.phase === "return" && frame.returned === 2),
            body: (
                <p>
                    <code>fact(2)</code> was waiting for exactly that 1. It finishes its line, 2 × 1
                    = 2, returns 2 and leaves the stack.
                </p>
            ),
        },
        {
            title: "Unwinding",
            short: "Unwind",
            kind: "step",
            badge: "Return",
            frame: at(frame => frame.phase === "return" && frame.returned === 6),
            body: (
                <p>
                    Next <code>fact(3)</code> wakes up with 2 and returns 3 × 2 = 6. The calls end
                    in the reverse order they started.
                </p>
            ),
            note: { label: "NOTICE", text: "Last call in, first call out: the stack is LIFO." },
        },
        {
            title: "The answer",
            short: "Answer",
            kind: "result",
            frame: at(frame => frame.phase === "done" && frame.hasBaseCase),
            body: (
                <p>
                    <code>fact(4)</code> returns 4 × 6 = <strong>24</strong> and the stack is empty
                    again. Four calls, so O(n) time and O(n) stack space.
                </p>
            ),
        },
        {
            title: "Without a base case",
            short: "Overflow",
            kind: "warning",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Drop the <code>if n &lt;= 1</code> check and nothing ever stops. The calls keep
                    piling up past <code>fact(0)</code> into negative numbers until the stack runs
                    out of room.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: "That crash is a stack overflow. Very deep recursion can hit it even with a base case.",
                tone: "warn",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
