import type { Lesson, SimulationProps } from "./types";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Operation = { kind: "push"; value: number } | { kind: "top" } | { kind: "pop" };

type Input = { operations: Operation[] };

type Phase = "start" | "push" | "top" | "pop" | "empty";

type Item = { id: number; value: number };

type Frame = {
    stack: Item[];
    /** Values that have left the stack, in the order they left. */
    output: Item[];
    phase: Phase;
    /** Value pushed, read or popped by this operation. */
    value: number | null;
};

const LAYER = 1.02;
const BASE = 0.3;
const OUTPUT_X = 3;

function makeFrames({ operations }: Input): Frame[] {
    const stack: Item[] = [];
    const output: Item[] = [];
    const frames: Frame[] = [];
    const add = (phase: Phase, value: number | null) =>
        frames.push({ stack: [...stack], output: [...output], phase, value });

    add("start", null);
    operations.forEach((operation, id) => {
        if (operation.kind === "push") {
            stack.push({ id, value: operation.value });
            add("push", operation.value);
            return;
        }
        const top = stack[stack.length - 1];
        if (!top) {
            add("empty", null);
            return;
        }
        if (operation.kind === "top") {
            add("top", top.value);
            return;
        }
        stack.pop();
        output.push(top);
        add("pop", top.value);
    });
    return frames;
}

function operationText(frame: Frame): string {
    if (frame.phase === "push") return `push(${frame.value})`;
    if (frame.phase === "top") return `top() → ${frame.value}`;
    if (frame.phase === "pop") return `pop() → ${frame.value}`;
    if (frame.phase === "empty") return "pop() on an empty stack";
    return "an empty stack";
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const height = BASE + frame.stack.length * LAYER;
    return (
        <Stage label="A stack of values" caption="only the top can be touched">
            <Block
                x={-0.3}
                y={-0.3}
                w={1.6}
                d={1.6}
                h={BASE}
                tone="dark"
                label="STACK"
                labelFace="left"
                labelSize={9}
                isStatic
            />
            {frame.stack.map((item, level) => {
                const isTop = level === frame.stack.length - 1;
                const isTouched = isTop && (frame.phase === "push" || frame.phase === "top");
                return (
                    <Block
                        key={item.id}
                        x={0}
                        y={0}
                        z={BASE + level * LAYER}
                        label={item.value}
                        labelFace="left"
                        labelSize={22}
                        tone={isTouched ? "hot" : isTop ? "tint" : "plain"}
                    />
                );
            })}
            {frame.output.map((item, order) => {
                const isNewest = frame.phase === "pop" && order === frame.output.length - 1;
                return (
                    <Block
                        key={item.id}
                        x={OUTPUT_X + order * 1.2}
                        y={0}
                        z={isNewest ? 0.4 : 0}
                        h={0.8}
                        label={item.value}
                        tone={isNewest ? "good" : "plain"}
                    />
                );
            })}
            {frame.output.length > 0 ? (
                <FloorText at={[OUTPUT_X + 0.5, 1.7, 0]} text="OUT" size={12} />
            ) : null}
            {frame.stack.length > 0 ? (
                <Tag at={[0.5, 0.5, height]} text="top" offset={[-50, -30]} />
            ) : null}
            <Tag
                at={[1, 0.5, Math.max(height - 0.5, BASE)]}
                text={operationText(frame)}
                offset={[90, -70]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="The stack"
                badge={`size ${frame.stack.length}`}
                isHighlighted={panel === "stack"}
            >
                <CellRow
                    label="Bottom to top"
                    cells={frame.stack.map((item, level) => ({
                        label: item.value,
                        state: level === frame.stack.length - 1 ? "hot" : "live",
                    }))}
                    emptyLabel="empty"
                />
                <p className="muted" style={{ marginTop: 8 }}>
                    Bottom → top. Popped so far:{" "}
                    {frame.output.map(item => item.value).join(", ") || "none"}.
                </p>
            </SidePanel>
            <SidePanel title="Operations" isHighlighted={panel === "cost"}>
                <StatRow
                    label="push(x)"
                    hint="put x on top"
                    value="O(1)"
                    isActive={frame.phase === "push"}
                />
                <StatRow
                    label="top()"
                    hint="read the top"
                    value="O(1)"
                    isActive={frame.phase === "top"}
                />
                <StatRow
                    label="pop()"
                    hint="remove the top"
                    value="O(1)"
                    isActive={frame.phase === "pop"}
                />
                <StatRow label="size(), empty()" hint="keep a count" value="O(1)" />
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    push: [2, 3],
    top: [4, 5],
    pop: [6, 8],
    empty: [6, 7],
};

const DEFAULT_INPUT: Input = {
    operations: [
        { kind: "push", value: 10 },
        { kind: "push", value: 20 },
        { kind: "push", value: 30 },
        { kind: "push", value: 40 },
        { kind: "top" },
        { kind: "pop" },
        { kind: "pop" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "stacks");

export const stacks: Lesson<Input, Frame> = {
    id: "stacks",
    pseudocode: [
        "stack = empty list",
        "push(x):",
        "    put x after the last item",
        "top():",
        "    return the last item",
        "pop():",
        "    if stack is empty: error",
        "    remove and return the last item",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "What is a stack?",
            short: "Stack",
            kind: "concept",
            frame: at(frame => frame.phase === "push" && frame.value === 30),
            body: (
                <p>
                    A <strong>stack</strong> keeps items in a pile. New items go on the top, and the
                    top is the only item you can read or take away.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A pile of plates: you add and remove plates at the top only.",
                tone: "idea",
            },
        },
        {
            title: "Push",
            short: "Push",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "push" && frame.value === 40),
            panel: "stack",
            body: (
                <p>
                    <code>push(40)</code> puts 40 on top of 30. Nothing below it moves. The new item
                    is now the top.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(1): one write at the end, whatever the size.",
                tone: "scale",
            },
        },
        {
            title: "Top",
            short: "Top",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "top"),
            body: (
                <p>
                    <code>top()</code> (also called peek) tells you what is on top, 40, and leaves
                    it there. The stack does not change.
                </p>
            ),
            note: { label: "COST", text: "O(1): the top is always the last item.", tone: "scale" },
        },
        {
            title: "Pop",
            short: "Pop",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "pop"),
            body: (
                <p>
                    <code>pop()</code> removes the top and hands it back: 40 leaves, and 30 becomes
                    the new top.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: "Popping an empty stack is an error. Check empty() first.",
                tone: "warn",
            },
        },
        {
            title: "Last in, first out",
            short: "LIFO",
            kind: "idea",
            frame: TOUR.length - 1,
            panel: "stack",
            body: (
                <p>
                    Pop again and 30 comes out. Items leave in the reverse of the order they came
                    in. This is called <strong>LIFO</strong>: last in, first out.
                </p>
            ),
            note: { label: "NOTICE", text: "10 went in first, so it will come out last." },
        },
        {
            title: "Where you meet them",
            short: "In practice",
            kind: "concept",
            badge: "In practice",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    Undo in an editor, the back button in a browser and matching brackets all use a
                    stack. So does your program: each function call is pushed, and popped when it
                    returns.
                </p>
            ),
            note: {
                label: "BY THE WAY",
                text: "Infinite recursion overflows the call stack: that is the stack overflow.",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
