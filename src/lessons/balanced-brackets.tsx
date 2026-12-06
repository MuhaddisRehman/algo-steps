import type { Lesson, SimulationProps } from "./types";

import { ChartIcon, LayersIcon } from "../components/icons";
import { SidePanel } from "../components/side-panel";
import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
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
    const view = viewFor(
        [
            { x: STACK_X - 0.3, y: -0.3, z: 0, w: 1.6, d: 1.6, h: 6.4 },
            { x: 0, y: 0, z: 0, w: Math.max(characters.length, 6) * 1.05, d: 1, h: 0.6 },
        ],
        50,
        20
    );

    return (
        <Stage view={view} label="Balanced brackets with a stack">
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
                title="Reading the text"
                badge={`${Math.min(frame.index + 1, input.text.length)} / ${input.text.length}`}
                icon={<LayersIcon size={15} />}
                isHighlighted={panel === "text"}
            >
                <div className="cells" aria-label="Input text">
                    {[...input.text].map((bracket, index) => {
                        let state = "";
                        if (index < frame.index) state = "is-dead";
                        if (index === frame.index) state = "is-hot";
                        return (
                            <span key={index} className={`cell ${state}`}>
                                {bracket}
                            </span>
                        );
                    })}
                </div>
                <p className="muted" style={{ marginTop: 8 }}>
                    {verdictText(frame, input.text)}
                </p>
            </SidePanel>
            <SidePanel
                title="Waiting to close"
                badge={`depth ${frame.stack.length}`}
                icon={<ChartIcon size={15} />}
                isHighlighted={panel === "stack"}
            >
                <div className="cells">
                    {frame.stack.length === 0 ? <span className="cell is-dead">empty</span> : null}
                    {frame.stack.map((item, index) => (
                        <span
                            key={index}
                            className={`cell ${index === frame.stack.length - 1 ? "is-hot" : "is-live"}`}
                        >
                            {item.bracket}
                        </span>
                    ))}
                </div>
                <p className="muted" style={{ marginTop: 8 }}>
                    Bottom → top. Only the top can be matched.
                </p>
            </SidePanel>
        </>
    );
}

const DEFAULT_INPUT: Input = { text: "{[()()]}" };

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
            title: "Last in, first out",
            short: "LIFO",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    A stack is a pile: you can only add to the top (<strong>push</strong>) or take
                    from the top (<strong>pop</strong>). The last thing in is the first thing out.
                </p>
            ),
        },
        {
            title: "Openers go on the stack",
            short: "Push",
            kind: "step",
            frame: 1,
            body: (
                <p>
                    Read <code>{"{[()()]}"}</code> from the left. <code>{"{"}</code> opens something
                    we must close later, so push it.
                </p>
            ),
        },
        {
            title: "The newest opener is on top",
            panel: "stack",
            short: "Push more",
            kind: "step",
            frame: 3,
            body: (
                <p>
                    <code>[</code> and <code>(</code> are pushed too. The top is always the most
                    recent opener, which is exactly the one that must close first.
                </p>
            ),
        },
        {
            title: "A closer must match the top",
            panel: "text",
            short: "Pop",
            kind: "step",
            frame: 4,
            body: (
                <p>
                    <code>)</code> matches the <code>(</code> on top, so pop it. If it did not
                    match, or the stack were empty, the text would be broken right here.
                </p>
            ),
            note: {
                label: "KEY IDEA",
                text: "Brackets close in reverse order of opening: that is LIFO.",
            },
        },
        {
            title: "Balanced",
            short: "Balanced",
            kind: "result",
            frame: 9,
            body: (
                <p>
                    Every closer matched its top and the stack is empty at the end. One pass, one
                    push or pop per character: <strong>O(n)</strong> time.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: 'An empty stack at the end matters: "((" has no mismatch but is still broken.',
                tone: "warn",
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
