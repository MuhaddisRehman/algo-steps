import type { Lesson, LabProps, SimulationProps } from "./types";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { FloorText } from "../components/iso/floor-text";

type Input = { values: number[]; target: number };

type Phase = "start" | "check" | "found" | "missing";

type Frame = { left: number; right: number; phase: Phase; checks: number };

const GAP = 1.2;

function makeFrames({ values, target }: Input): Frame[] {
    let left = 0;
    let right = values.length - 1;
    let checks = 0;
    const frames: Frame[] = [{ left, right, phase: "start", checks }];
    while (left < right) {
        checks += 1;
        const sum = values[left] + values[right];
        frames.push({ left, right, phase: "check", checks });
        if (sum === target) {
            frames.push({ left, right, phase: "found", checks });
            return frames;
        }
        if (sum < target) left += 1;
        else right -= 1;
    }
    frames.push({ left, right, phase: "missing", checks });
    return frames;
}

function verdict(input: Input, frame: Frame): string {
    const sum = input.values[frame.left] + input.values[frame.right];
    const sumText = `${input.values[frame.left]} + ${input.values[frame.right]} = ${sum}`;
    if (sum === input.target) return `${sumText} ✓`;
    return sum < input.target ? `${sumText} < ${input.target}` : `${sumText} > ${input.target}`;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { values } = input;
    const view = viewFor(
        [{ x: -0.4, y: -0.3, z: 0, w: values.length * GAP + 0.6, d: 1.6, h: 3 }],
        50,
        30
    );
    const isActive = frame.phase !== "missing";

    return (
        <Stage
            view={view}
            label={`Find two numbers that add to ${input.target}`}
            caption={`target sum = ${input.target}`}
        >
            <Block x={-0.4} y={-0.3} w={values.length * GAP + 0.6} d={1.6} h={0.5} tone="dark" />
            {values.map((value, index) => {
                const isPointer = isActive && (index === frame.left || index === frame.right);
                const isOut = index < frame.left || index > frame.right;
                let tone: "plain" | "hot" | "good" | "dark" = "plain";
                if (isOut) tone = "dark";
                if (isPointer) tone = frame.phase === "found" ? "good" : "hot";
                return (
                    <Block
                        key={index}
                        x={index * GAP}
                        y={0}
                        z={0.5 + (isPointer ? 0.5 : 0)}
                        label={value}
                        tone={tone}
                        opacity={isOut ? 0.35 : 1}
                    />
                );
            })}
            {values.map((_, index) => (
                <FloorText key={index} at={[index * GAP + 0.5, 2, 0]} text={String(index)} />
            ))}
            {isActive ? (
                <>
                    <FloorText at={[frame.left * GAP + 0.5, 2.8, 0]} text="left" isAccent />
                    <FloorText at={[frame.right * GAP + 0.5, 2.8, 0]} text="right" isAccent />
                </>
            ) : null}
            {frame.phase === "check" || frame.phase === "found" ? (
                <Tag
                    at={[((frame.left + frame.right) / 2) * GAP + 0.5, 0.5, 1.6]}
                    text={verdict(input, frame)}
                    offset={[0, -110]}
                    isAccent
                />
            ) : null}
            {frame.phase === "missing" ? (
                <Tag
                    at={[(values.length * GAP) / 2, 0.5, 1]}
                    text="pointers met: no pair"
                    offset={[0, -70]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame }: SimulationProps<Input, Frame>) {
    const pairsByBruteForce = (input.values.length * (input.values.length - 1)) / 2;
    return (
        <>
            <div className="cells">
                {input.values.map((value, index) => {
                    let state = "is-live";
                    if (index < frame.left || index > frame.right) state = "is-dead";
                    if (
                        frame.phase !== "missing" &&
                        (index === frame.left || index === frame.right)
                    )
                        state = frame.phase === "found" ? "is-good" : "is-hot";
                    return (
                        <span key={index} className={`cell ${state}`}>
                            {value}
                        </span>
                    );
                })}
            </div>
            <div style={{ marginTop: 10 }}>
                <div className="stat-row is-active">
                    <span>Sums checked</span>
                    <span className="stat-value">{frame.checks}</span>
                </div>
                <div className="stat-row">
                    <span>
                        Every pair<small>brute force</small>
                    </span>
                    <span className="stat-value">{pairsByBruteForce}</span>
                </div>
            </div>
            <p className="muted">Each check moves one pointer inward, so at most n − 1 checks.</p>
        </>
    );
}

function Lab({ input, setInput }: LabProps<Input>) {
    return (
        <div className="lab-controls">
            <div className="lab-row">
                <label htmlFor="pair-target">Target {input.target}</label>
                <input
                    id="pair-target"
                    type="range"
                    min={2}
                    max={30}
                    value={input.target}
                    onChange={event => setInput({ ...input, target: Number(event.target.value) })}
                />
            </div>
            <p className="muted">Try a target no pair can reach, such as 2 or 29.</p>
        </div>
    );
}

const DEFAULT_INPUT: Input = { values: [1, 3, 4, 6, 8, 11, 14], target: 19 };

export const twoPointers: Lesson<Input, Frame> = {
    id: "two-pointers",
    title: "Two Pointers",
    chapterId: "searching",
    summary: "Find a pair with a given sum in sorted data by walking inward from both ends.",
    complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)" },
    pseudocode: [
        "pair_with_sum(a, target):",
        "    left = 0, right = n - 1",
        "    while left < right:",
        "        s = a[left] + a[right]",
        "        if s == target: return (left, right)",
        "        if s < target: left = left + 1",
        "        else: right = right - 1",
        "    return none",
    ],
    defaultInput: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Two numbers, one sum",
            short: "The task",
            kind: "concept",
            frame: 0,
            body: (
                <p>
                    Which two blocks add up to <strong>19</strong>? Trying every pair works, but
                    takes n(n − 1)/2 checks. The row is sorted, and that helps.
                </p>
            ),
            note: { label: "NEEDS", text: "The data must be sorted.", tone: "warn" },
        },
        {
            title: "Start at both ends",
            short: "Both ends",
            kind: "action",
            frame: 1,
            body: (
                <p>
                    Put one pointer on the smallest value and one on the largest. 1 + 14 = 15. That
                    is too small.
                </p>
            ),
        },
        {
            title: "Too small: move left",
            short: "Move left",
            kind: "action",
            frame: 2,
            body: (
                <p>
                    The right pointer already holds the biggest value, so the only way to grow the
                    sum is to move <code>left</code> up. 3 + 14 = 17, still too small.
                </p>
            ),
            note: { label: "KEY IDEA", text: "Each comparison rules out a whole row of pairs." },
        },
        {
            title: "Too big: move right",
            short: "Move right",
            kind: "action",
            frame: 4,
            body: (
                <p>
                    6 + 14 = 20 is too big. The left pointer is already as small as it can usefully
                    be, so shrink the sum by moving <code>right</code> down.
                </p>
            ),
        },
        {
            title: "Found the pair",
            short: "Found",
            kind: "result",
            frame: 7,
            body: (
                <p>
                    8 + 11 = 19. Six checks instead of the 21 a brute-force search could need. The
                    pointers never move backwards, so the cost is <strong>O(n)</strong>.
                </p>
            ),
        },
    ],
    activeLines: frame =>
        ({ start: [1, 2], check: [3, 4, 6, 7], found: [5], missing: [8] })[frame.phase],
    describe: frame => {
        if (frame.phase === "start") return "Pointers start at both ends of the sorted row.";
        if (frame.phase === "found")
            return `Found a pair at indexes ${frame.left} and ${frame.right}.`;
        if (frame.phase === "missing")
            return `The pointers met after ${frame.checks} checks: no pair works.`;
        return `Check ${frame.checks}: left = ${frame.left}, right = ${frame.right}.`;
    },
    sideTitle: "Pointers",
    Scene,
    Side,
    Lab,
    quiz: [
        {
            question: "The current sum is bigger than the target. Which pointer moves?",
            options: ["left moves right", "right moves left", "both move"],
            answer: 1,
            why: "Moving right down picks a smaller value and so lowers the sum.",
        },
        {
            question: "What is the time cost of the two-pointer pair search?",
            options: ["O(log n)", "O(n)", "O(n²)"],
            answer: 1,
            why: "Every check moves one pointer inward, so there are at most n − 1 checks.",
        },
        {
            question: "Why does this method need sorted data?",
            options: [
                "So a pointer move predictably grows or shrinks the sum",
                "So it can use recursion",
                "It does not need sorted data",
            ],
            answer: 0,
            why: "Only in sorted data does moving left raise the sum and moving right lower it.",
        },
    ],
};
