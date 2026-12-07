import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { Shelf } from "../components/iso/shelf";
import { countLabel } from "../lib/count-label";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { SHELF } from "../components/iso/shelf-geometry";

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
    const isActive = frame.phase !== "missing";
    const range: [number, number] | null = isActive ? [frame.left, frame.right] : null;

    return (
        <Stage
            label={`Find two numbers that add to ${input.target}`}
            caption={`target sum = ${input.target}`}
        >
            <Shelf count={values.length} gap={GAP} range={range} />
            {values.map((value, index) => {
                const isPointer = isActive && (index === frame.left || index === frame.right);
                const isOut = index < frame.left || index > frame.right;
                let tone: BlockTone = "plain";
                if (isOut) tone = "faded";
                if (isPointer) tone = frame.phase === "found" ? "good" : "tint";
                return (
                    <Block
                        key={index}
                        x={index * GAP}
                        y={isOut ? -0.5 : 0}
                        z={SHELF.height + (isOut ? 1 : 0)}
                        label={value}
                        tone={tone}
                        enterDelay={index * 45}
                    />
                );
            })}
            {isActive ? (
                <>
                    <Tag
                        at={[frame.left * GAP + 0.5, SHELF.front, 0]}
                        text="left"
                        offset={[-20, 46]}
                    />
                    <Tag
                        at={[frame.right * GAP + 0.5, SHELF.front, 0]}
                        text="right"
                        offset={[20, 46]}
                    />
                </>
            ) : null}
            {frame.phase === "check" || frame.phase === "found" ? (
                <Tag
                    at={[((frame.left + frame.right) / 2) * GAP + 0.5, 0.5, SHELF.height + 1]}
                    text={verdict(input, frame)}
                    offset={[0, -110]}
                    isAccent
                />
            ) : null}
            {frame.phase === "missing" ? (
                <Tag
                    at={[(values.length * GAP) / 2, 0.5, SHELF.height + 1]}
                    text="pointers met: no pair"
                    offset={[0, -90]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const pairsByBruteForce = (input.values.length * (input.values.length - 1)) / 2;
    return (
        <>
            <SidePanel
                title="Pointers"
                badge={countLabel(frame.checks, "check")}
                isHighlighted={panel === "pointers"}
            >
                <CellRow
                    cells={input.values.map((value, index) => {
                        let state: CellState = "live";
                        if (index < frame.left || index > frame.right) state = "dead";
                        if (
                            frame.phase !== "missing" &&
                            (index === frame.left || index === frame.right)
                        )
                            state = frame.phase === "found" ? "good" : "hot";
                        return { label: value, state };
                    })}
                />
            </SidePanel>
            <SidePanel title="Checks compared" isHighlighted={panel === "cost"}>
                <StatRow label="Two pointers" value={frame.checks} tickOn={frame.checks} isActive />
                <StatRow label="Every pair" hint="brute force" value={pairsByBruteForce} />
                <p className="muted">Each check moves one pointer inward: at most n − 1 checks.</p>
            </SidePanel>
        </>
    );
}

const DEFAULT_INPUT: Input = { values: [1, 4, 5, 7, 10, 12, 15], target: 14 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "two-pointers");

export const twoPointers: Lesson<Input, Frame> = {
    id: "two-pointers",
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
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A sorted row",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Which two blocks add up to <strong>14</strong>? Trying every pair works, but
                    takes n(n − 1)/2 checks. The row is sorted, and that lets us do much better.
                </p>
            ),
            note: { label: "NEEDS", text: "The data must be sorted.", tone: "warn" },
        },
        {
            title: "Start at both ends",
            panel: "pointers",
            short: "Both ends",
            kind: "step",
            badge: "Compare",
            frame: at(frame => frame.phase === "check" && frame.checks === 1),
            body: (
                <p>
                    Put <code>left</code> on the smallest value and <code>right</code> on the
                    largest. Add the two: 1 + 15 = 16.
                </p>
            ),
            note: {
                label: "SO",
                text: "One sum tells us which pointer can move, never both.",
            },
        },
        {
            title: "Too big: step right in",
            short: "Move right",
            kind: "step",
            badge: "Narrow",
            frame: at(frame => frame.phase === "check" && frame.checks === 2),
            body: (
                <p>
                    16 is more than 14. Pairing 15 with anything bigger than 1 would be even worse,
                    so 15 is ruled out. Move <code>right</code> down: 1 + 12 = 13.
                </p>
            ),
            note: {
                label: "SO",
                text: "Each comparison throws away a whole row of pairs at once.",
            },
        },
        {
            title: "Too small: step left in",
            short: "Move left",
            kind: "step",
            badge: "Narrow",
            frame: at(frame => frame.phase === "check" && frame.checks === 3),
            body: (
                <p>
                    13 is less than 14. The right pointer is already as big as it can still be, so
                    the only way up is to move <code>left</code>: 4 + 12 = 16, too big again.
                </p>
            ),
        },
        {
            title: "Found",
            short: "Found",
            kind: "result",
            frame: at(frame => frame.phase === "found"),
            body: (
                <p>Right steps in once more: 4 + 10 = 14. The pair is found after four checks.</p>
            ),
        },
        {
            title: "Why it is fast",
            panel: "cost",
            short: "Cost",
            kind: "cost",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Every check moves one pointer inward and they never move back, so there are at
                    most n − 1 checks: <strong>O(n)</strong> instead of the 21 pairs brute force
                    could try.
                </p>
            ),
            note: {
                label: "ELSEWHERE",
                text: "The same squeeze finds pairs for three-sum and the container with most water.",
            },
        },
    ],
    activeLines: frame =>
        ({ start: [1, 2], check: [3, 4, 6, 7], found: [5], missing: [8] })[frame.phase],
    Scene,
    Side,
};
