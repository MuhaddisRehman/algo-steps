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

type Input = { items: string[] };

type Phase = "visit" | "record" | "done";

/** A node is the string of choices that led to it: "1" = take, "0" = leave. */
type Frame = { visited: string[]; current: string | null; phase: Phase; found: string[] };

const LEAF_GAP = 1.35;
const LEVEL_GAP = 2.3;
const SIZE = 1;

function subsetOf(path: string, items: string[]): string {
    const chosen = [...path].flatMap((choice, index) => (choice === "1" ? [items[index]] : []));
    return chosen.length === 0 ? "∅" : chosen.join("");
}

function makeFrames({ items }: Input): Frame[] {
    const visited: string[] = [];
    const found: string[] = [];
    const frames: Frame[] = [];
    const explore = (path: string) => {
        visited.push(path);
        if (path.length === items.length) {
            found.push(path);
            frames.push({
                visited: [...visited],
                current: path,
                phase: "record",
                found: [...found],
            });
            return;
        }
        frames.push({ visited: [...visited], current: path, phase: "visit", found: [...found] });
        explore(`${path}0`);
        explore(`${path}1`);
    };
    explore("");
    frames.push({ visited: [...visited], current: null, phase: "done", found: [...found] });
    return frames;
}

function place(path: string, levels: number): [number, number] {
    const leaves = 2 ** levels;
    const slot = leaves / 2 ** path.length;
    const index = path.length === 0 ? 0 : parseInt(path, 2);
    return [(index + 0.5) * slot * LEAF_GAP - SIZE / 2, path.length * LEVEL_GAP];
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const levels = input.items.length;
    const view = viewFor(
        [
            {
                x: -0.4,
                y: -0.4,
                z: 0,
                w: 2 ** levels * LEAF_GAP + 0.4,
                d: levels * LEVEL_GAP + 2,
                h: 1.6,
            },
        ],
        40,
        30
    );
    const onPath = (path: string) => frame.current !== null && frame.current.startsWith(path);
    const drawOrder = [...frame.visited].sort((a, b) => {
        const [ax, ay] = place(a, levels);
        const [bx, by] = place(b, levels);
        return ax + ay - (bx + by);
    });

    return (
        <Stage
            view={view}
            label="Decision tree of take or leave"
            caption="left = leave it, right = take it"
        >
            {Array.from({ length: levels }, (_, level) => (
                <FloorText
                    key={`level-${level}`}
                    at={[-1.1, level * LEVEL_GAP + LEVEL_GAP / 2 + 0.5, 0]}
                    text={input.items[level]}
                    size={16}
                    isAccent={frame.current !== null && frame.current.length === level + 1}
                />
            ))}
            {frame.visited
                .filter(path => path.length > 0)
                .map(path => {
                    const [x, y] = place(path, levels);
                    const [px, py] = place(path.slice(0, -1), levels);
                    return (
                        <FloorEdge
                            key={`edge-${path}`}
                            from={[px + SIZE / 2, py + SIZE / 2, 0]}
                            to={[x + SIZE / 2, y + SIZE / 2, 0]}
                            isActive={onPath(path)}
                        />
                    );
                })}
            {drawOrder.map(path => {
                const [x, y] = place(path, levels);
                const isLeaf = path.length === levels;
                let tone: BlockTone = onPath(path) ? "tint" : "plain";
                if (isLeaf) tone = "good";
                if (frame.current === path) tone = "hot";
                return (
                    <Block
                        key={path || "root"}
                        x={x}
                        y={y}
                        w={SIZE}
                        d={SIZE}
                        h={isLeaf ? 0.8 : 0.5}
                        label={subsetOf(path, input.items)}
                        labelSize={15}
                        tone={tone}
                    />
                );
            })}
            {frame.current !== null ? (
                <Tag
                    at={
                        [
                            ...place(frame.current, levels).map(
                                (value, index) => value + (index === 0 ? SIZE : SIZE / 2)
                            ),
                            0.6,
                        ] as [number, number, number]
                    }
                    text={
                        frame.phase === "record"
                            ? `record ${subsetOf(frame.current, input.items)}`
                            : frame.current.length === 0
                              ? "decide a"
                              : `decide ${input.items[frame.current.length]}`
                    }
                    offset={[60, -50]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const total = 2 ** input.items.length;
    return (
        <>
            <SidePanel
                title="Subsets found"
                badge={`${frame.found.length} / ${total}`}
                icon={<LayersIcon size={15} />}
                isHighlighted={panel === "found"}
            >
                <div className="cells">
                    {frame.found.length === 0 ? (
                        <span className="cell is-dead">none yet</span>
                    ) : null}
                    {frame.found.map(path => (
                        <span
                            key={path}
                            className={`cell ${frame.current === path ? "is-hot" : "is-good"}`}
                        >
                            {subsetOf(path, input.items)}
                        </span>
                    ))}
                </div>
            </SidePanel>
            <SidePanel
                title="How fast it grows"
                icon={<ChartIcon size={15} />}
                isHighlighted={panel === "growth"}
            >
                {[3, 10, 20, 30].map(count => (
                    <div className="stat-row" key={count}>
                        <span>{count} items</span>
                        <span className="stat-value">{(2 ** count).toLocaleString()}</span>
                    </div>
                ))}
                <p className="muted">Every extra item doubles the number of subsets.</p>
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = { visit: [4, 5, 6], record: [2, 3], done: [1] };

export const subsets: Lesson<Input, Frame> = {
    id: "subsets",
    pseudocode: [
        "explore(i, chosen):",
        "    if i == len(items):",
        "        record(chosen); return",
        "    explore(i + 1, chosen)            # leave items[i]",
        "    chosen.push(items[i]); explore(i + 1, chosen)  # take it",
        "    chosen.pop()                      # undo the choice",
    ],
    input: { items: ["a", "b", "c"] },
    makeFrames,
    steps: [
        {
            title: "Every possible group",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Three items: a, b and c. List every group you could make from them, including
                    the empty one and all three together.
                </p>
            ),
        },
        {
            title: "Two choices per item",
            short: "Choices",
            kind: "concept",
            frame: 1,
            body: (
                <p>
                    Go through the items in order. For each one there are only two choices:{" "}
                    <strong>leave it</strong> (left branch) or <strong>take it</strong> (right
                    branch).
                </p>
            ),
            note: { label: "NOTICE", text: "Each level of the tree decides one item." },
        },
        {
            title: "A full set of choices",
            short: "First leaf",
            kind: "step",
            frame: 3,
            panel: "found",
            body: (
                <p>
                    After deciding all three, we reach a leaf. Leaving everything gives the empty
                    set, ∅. Record it.
                </p>
            ),
        },
        {
            title: "Back up one level",
            short: "Backtrack",
            kind: "step",
            frame: 5,
            body: (
                <p>
                    Return to the last decision and try the other branch. Undoing the latest choice
                    and trying the next one is <strong>backtracking</strong>.
                </p>
            ),
        },
        {
            title: "Now take a",
            short: "Switch",
            kind: "step",
            frame: 8,
            body: (
                <p>
                    The whole left half is finished: every subset without a. Undo back to the root
                    and take a instead.
                </p>
            ),
        },
        {
            title: "All eight subsets",
            short: "Done",
            kind: "result",
            frame: 15,
            panel: "found",
            body: (
                <p>
                    Every leaf is a different subset, and every subset is a leaf. Three items gave 2
                    × 2 × 2 = 8.
                </p>
            ),
        },
        {
            title: "It doubles every time",
            short: "Cost",
            kind: "cost",
            frame: 15,
            panel: "growth",
            body: (
                <p>
                    n items give 2ⁿ subsets, so listing them all is <strong>O(2ⁿ)</strong>. 30 items
                    already give over a billion.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: "Backtracking pays off when you can cut a branch early, before reaching its leaves.",
                tone: "warn",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
