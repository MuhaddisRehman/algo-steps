import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Input = { text: string };

type Phase = "start" | "push" | "pop" | "mismatch" | "unclosed" | "balanced";

type StackItem = { id: number; bracket: string };

type Frame = { index: number; stack: StackItem[]; phase: Phase };

const PAIRS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
const OPENERS = new Set(Object.values(PAIRS));
const STACK_X = -3.2;

function makeFrames({ text }: Input): Frame[] {
    const stack: StackItem[] = [];
    const frames: Frame[] = [{ index: -1, stack: [], phase: "start" }];
    for (let index = 0; index < text.length; index += 1) {
        const bracket = text[index];
        if (OPENERS.has(bracket)) {
            stack.push({ id: index, bracket });
            frames.push({ index, stack: [...stack], phase: "push" });
        } else {
            const top = stack[stack.length - 1];
            if (!top || top.bracket !== PAIRS[bracket]) {
                frames.push({ index, stack: [...stack], phase: "mismatch" });
                return frames;
            }
            stack.pop();
            frames.push({ index, stack: [...stack], phase: "pop" });
        }
    }
    frames.push({
        index: text.length,
        stack: [...stack],
        phase: stack.length === 0 ? "balanced" : "unclosed",
    });
    return frames;
}

function verdictText(frame: Frame, text: string): string {
    const bracket = text[frame.index];
    switch (frame.phase) {
        case "start":
            return "Read the text left to right with an empty stack.";
        case "push":
            return `"${bracket}" opens something: push it.`;
        case "pop":
            return `"${bracket}" matches the top: pop it.`;
        case "mismatch":
            return `"${bracket}" does not match the top: not balanced.`;
        case "unclosed":
            return `The text ended with ${frame.stack.length} opener(s) still waiting: not balanced.`;
        default:
            return "The text ended and the stack is empty: balanced.";
    }
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const characters = [...input.text];

    return (
        <Stage label="Balanced brackets with a stack">
            {/* the stack */}
            <Block
                x={STACK_X - 0.3}
                y={-0.3}
                w={1.6}
                d={1.6}
                h={0.3}
                tone="dark"
                label="STACK"
                labelFace="left"
                labelSize={9}
            />
            {frame.stack.map((item, level) => (
                <Block
                    key={item.id}
                    x={STACK_X}
                    y={0}
                    z={0.3 + level * 1.02}
                    label={item.bracket}
                    labelFace="left"
                    labelSize={26}
                    tone={level === frame.stack.length - 1 ? "hot" : "plain"}
                />
            ))}
            {frame.stack.length > 0 ? (
                <Tag
                    at={[STACK_X + 0.5, 0.5, 0.3 + frame.stack.length * 1.02]}
                    text="top"
                    offset={[-46, -26]}
                />
            ) : null}

            {/* the input text */}
            {characters.map((bracket, index) => {
                const isDone = index < frame.index;
                const isCurrent = index === frame.index;
                let tone: "plain" | "hot" | "dark" | "good" = "plain";
                if (isDone) tone = "dark";
                if (isCurrent) tone = "hot";
                return (
                    <Block
                        key={index}
                        x={index * 1.05}
                        y={0}
                        z={isCurrent ? 0.4 : 0}
                        h={0.9}
                        label={bracket}
                        labelFace="left"
                        labelSize={24}
                        tone={tone}
                        opacity={isDone ? 0.45 : 1}
                    />
                );
            })}
            {characters.map((_, index) => (
                <FloorText
                    key={index}
                    at={[index * 1.05 + 0.5, 1.7, 0]}
                    text={String(index)}
                    size={11}
                />
            ))}
            {frame.phase === "balanced" ||
            frame.phase === "unclosed" ||
            frame.phase === "mismatch" ? (
                <Tag
                    at={[(characters.length * 1.05) / 2, 0.5, 0.6]}
                    text={frame.phase === "balanced" ? "balanced ✓" : "not balanced ✗"}
                    offset={[0, -80]}
                    isAccent={frame.phase !== "balanced"}
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="Reading along"
                badge={`${Math.min(frame.index + 1, input.text.length)} / ${input.text.length}`}
                isHighlighted={panel === "text"}
            >
                <CellRow
                    label="Input text"
                    cells={[...input.text].map((bracket, index) => {
                        let state: CellState | null = null;
                        if (index < frame.index) state = "dead";
                        if (index === frame.index) state = "hot";
                        return { label: bracket, state };
                    })}
                />
                <p className="muted" style={{ marginTop: 8 }}>
                    {verdictText(frame, input.text)}
                </p>
            </SidePanel>
            <SidePanel
                title="Waiting to close"
                badge={`depth ${frame.stack.length}`}
                isHighlighted={panel === "stack"}
            >
                <CellRow
                    cells={frame.stack.map((item, index) => ({
                        label: item.bracket,
                        state: index === frame.stack.length - 1 ? "hot" : "live",
                    }))}
                    emptyLabel="empty"
                />
                <p className="muted" style={{ marginTop: 8 }}>
                    Bottom → top. Only the top can be matched.
                </p>
            </SidePanel>
        </>
    );
}

const DEFAULT_INPUT: Input = { text: "{[()()]}" };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "balanced-brackets");

export const balancedBrackets: Lesson<Input, Frame> = {
    id: "balanced-brackets",
    pseudocode: [
        "balanced(text):",
        "    stack = []",
        "    for ch in text:",
        "        if ch is an opener: push ch",
        "        else if stack is empty or top doesn't match ch:",
        "            return false",
        "        else: pop",
        "    return stack is empty",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Does every bracket close?",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Is <code>{"{[()()]}"}</code> balanced? Every opener needs a closer of the same
                    kind, and an inner pair must close before the pair around it. A{" "}
                    <strong>stack</strong> tracks exactly that.
                </p>
            ),
        },
        {
            title: "Openers go on the stack",
            short: "Push",
            kind: "step",
            badge: "Push",
            frame: at(frame => frame.phase === "push"),
            body: (
                <p>
                    Read <code>{"{[()()]}"}</code> from the left. <code>{"{"}</code> opens something
                    we must close later, so push it.
                </p>
            ),
        },
        {
            title: "The newest waits on top",
            panel: "stack",
            short: "Push more",
            kind: "step",
            badge: "Push",
            frame: at(frame => frame.stack.length === 3),
            body: (
                <p>
                    <code>[</code> and <code>(</code> are pushed too. The top is always the most
                    recent opener, which is exactly the one that must close first.
                </p>
            ),
        },
        {
            title: "A closer checks the top",
            panel: "text",
            short: "Pop",
            kind: "step",
            badge: "Pop",
            frame: at(frame => frame.phase === "pop"),
            body: (
                <p>
                    <code>)</code> matches the <code>(</code> on top, so pop it. If it did not
                    match, or the stack were empty, the text would be broken right here.
                </p>
            ),
        },
        {
            title: "Empty at the end",
            short: "Balanced",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Every closer matched the top, and the stack is empty when the text ends, so the
                    text is <strong>balanced</strong>. Brackets close in the reverse order they
                    opened: last in, first out.
                </p>
            ),
            note: {
                label: "COST",
                text: "One pass with one push or pop per character: O(n) time, O(n) space.",
                tone: "scale",
            },
        },
        {
            title: "Three ways to fail",
            short: "Failures",
            kind: "warning",
            frame: TOUR.length - 1,
            panel: "stack",
            body: (
                <p>
                    A closer can meet the wrong opener on top, as in <code>(]</code>. A closer can
                    arrive when the stack is empty, as in <code>)(</code>. Or the text can end with
                    openers still waiting, as in <code>((</code>. Any one of them means not
                    balanced.
                </p>
            ),
            note: {
                label: "WHERE YOU MEET IT",
                text: "Code editors and compilers run this check to point at a missing bracket.",
            },
        },
    ],
    activeLines: frame =>
        ({
            start: [1, 2],
            push: [3, 4],
            pop: [5, 7],
            mismatch: [5, 6],
            unclosed: [8],
            balanced: [8],
        })[frame.phase],
    Scene,
    Side,
};
