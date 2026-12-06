import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { ChartIcon, LayersIcon } from "../components/icons";
import { SidePanel } from "../components/side-panel";
import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { Shelf } from "../components/iso/shelf";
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
    const view = viewFor(
        [
            {
                x: -SHELF.margin,
                y: SHELF.back - 1,
                z: 0,
                w: values.length * GAP + 0.8,
                d: 4.6,
                h: 3.2,
            },
        ],
        50,
        40
    );
    const isActive = frame.phase !== "missing";
    const range: [number, number] | null = isActive ? [frame.left, frame.right] : null;

    return (
        <Stage
            view={view}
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
                badge={`${frame.checks} ${frame.checks === 1 ? "check" : "checks"}`}
                icon={<LayersIcon size={15} />}
                isHighlighted={panel === "pointers"}
            >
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
            </SidePanel>
            <SidePanel
                title="Checks compared"
                icon={<ChartIcon size={15} />}
                isHighlighted={panel === "cost"}
            >
                <div className="stat-row is-active">
                    <span>Two pointers</span>
                    <span key={frame.checks} className="stat-value tick">
                        {frame.checks}
                    </span>
                </div>
                <div className="stat-row">
                    <span>
                        Every pair<small>brute force</small>
                    </span>
                    <span className="stat-value">{pairsByBruteForce}</span>
                </div>
                <p className="muted">Each check moves one pointer inward: at most n − 1 checks.</p>
            </SidePanel>
        </>
    );
}

const DEFAULT_INPUT: Input = { values: [1, 3, 4, 6, 8, 11, 14], target: 19 };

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
            title: "Two numbers, one sum",
            short: "The task",
            kind: "problem",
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
            panel: "pointers",
            short: "Both ends",
            kind: "step",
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
            kind: "step",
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
            kind: "step",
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
            panel: "cost",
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
    Scene,
    Side,
};
