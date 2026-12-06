import type { Lesson, LabProps, SimulationProps } from "./types";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";

type GrowthId = "constant" | "log" | "linear" | "quadratic";

type Input = { size: number };

type Frame = { size: number; focus: GrowthId | null };

type Growth = {
    id: GrowthId;
    name: string;
    label: string;
    lines: number[];
    steps: (n: number) => number;
};

const GROWTHS: Growth[] = [
    { id: "constant", name: "O(1)", label: "constant", lines: [1, 2], steps: () => 1 },
    {
        id: "log",
        name: "O(log n)",
        label: "logarithmic",
        lines: [4, 5],
        steps: n => Math.max(1, Math.ceil(Math.log2(n))),
    },
    { id: "linear", name: "O(n)", label: "linear", lines: [7, 8], steps: n => n },
    { id: "quadratic", name: "O(n²)", label: "quadratic", lines: [10, 11, 12], steps: n => n * n },
];

const MAX_SIZE = 10;
const CUBE = 0.55;
const PITCH = 0.74;
const PAD = 0.34;
const MIN_SLAB = 1.5;
const GAP = 0.7;
const SLAB_HEIGHTS = [0.7, 1.15, 1.6, 2.05];

type SlabLayout = {
    growth: Growth;
    steps: number;
    cols: number;
    y: number;
    w: number;
    d: number;
    h: number;
};

function slabSize(steps: number): { cols: number; w: number; d: number } {
    const cols = Math.ceil(Math.sqrt(steps));
    const rows = Math.ceil(steps / cols);
    const span = (count: number) => Math.max(MIN_SLAB, count * PITCH - (PITCH - CUBE) + PAD * 2);
    return { cols, w: span(cols), d: span(rows) };
}

/** Slabs climb towards the back (-y), each one taller than the one in front of it. */
function layoutFor(size: number): SlabLayout[] {
    let frontEdge = 0;
    return GROWTHS.map((growth, index) => {
        const steps = growth.steps(size);
        const { cols, w, d } = slabSize(steps);
        const y = frontEdge - d;
        frontEdge = y - GAP;
        return { growth, steps, cols, y, w, d, h: SLAB_HEIGHTS[index] };
    });
}

function opacityFor(frame: Frame, id: GrowthId): number {
    return frame.focus !== null && frame.focus !== id ? 0.28 : 1;
}

function Scene({ frame, frames }: SimulationProps<Input, Frame>) {
    const largest = Math.max(...frames.map(item => item.size));
    const view = viewFor(
        layoutFor(largest).map(slab => ({
            x: 0,
            y: slab.y,
            z: 0,
            w: slab.w,
            d: slab.d,
            h: slab.h + CUBE,
        })),
        70,
        60
    );
    const slabs = layoutFor(frame.size);
    const biggest = slabs[slabs.length - 1];

    return (
        <Stage view={view} label={`Step counts for n = ${frame.size}`}>
            {[...slabs].reverse().map(slab => {
                const cubes = Array.from({ length: slab.steps }, (_, index) => ({
                    index,
                    col: index % slab.cols,
                    row: Math.floor(index / slab.cols),
                })).sort((left, right) => left.col + left.row - (right.col + right.row));
                const isFocus = frame.focus === slab.growth.id;
                return (
                    <g
                        key={slab.growth.id}
                        style={{
                            opacity: opacityFor(frame, slab.growth.id),
                            transition: "opacity 0.35s",
                        }}
                    >
                        <Block
                            x={0}
                            y={slab.y}
                            w={slab.w}
                            d={slab.d}
                            h={slab.h}
                            label={slab.growth.name}
                            labelFace="left"
                            labelSize={14}
                        />
                        {cubes.map(cube => (
                            <Block
                                key={cube.index}
                                x={PAD + cube.col * PITCH}
                                y={slab.y + PAD + cube.row * PITCH}
                                z={slab.h}
                                w={CUBE}
                                d={CUBE}
                                h={CUBE}
                                tone={isFocus ? "hot" : "plain"}
                                enterDelay={Math.min(cube.index * 16, 900)}
                            />
                        ))}
                    </g>
                );
            })}
            {slabs.map(slab => (
                <g
                    key={slab.growth.id}
                    style={{
                        opacity: opacityFor(frame, slab.growth.id),
                        transition: "opacity 0.35s",
                    }}
                >
                    <Tag
                        at={[slab.w, slab.y + slab.d / 2, slab.h / 2]}
                        text={`${slab.steps} step${slab.steps === 1 ? "" : "s"}`}
                        offset={[58, 6]}
                        isAccent={frame.focus === slab.growth.id}
                    />
                </g>
            ))}
            <Tag
                at={[biggest.w / 2, biggest.y + biggest.d / 2, biggest.h + CUBE]}
                text={`n = ${frame.size}`}
                offset={[-24, -88]}
                isAccent
            />
        </Stage>
    );
}

function Side({ frame }: SimulationProps<Input, Frame>) {
    return (
        <>
            {GROWTHS.map(growth => (
                <div
                    key={growth.id}
                    className={`stat-row${frame.focus === growth.id ? " is-active" : ""}`}
                >
                    <span>
                        {growth.name}
                        <small>{growth.label}</small>
                    </span>
                    <span key={growth.steps(frame.size)} className="stat-value">
                        {growth.steps(frame.size)}
                    </span>
                </div>
            ))}
            <p className="muted" style={{ marginTop: 8 }}>
                Steps for <em>n</em> = {frame.size} items. One small cube is one step.
            </p>
        </>
    );
}

function Lab({ input, setInput }: LabProps<Input>) {
    return (
        <div className="lab-controls">
            <div className="lab-row">
                <label htmlFor="big-o-size">n = {input.size}</label>
                <input
                    id="big-o-size"
                    type="range"
                    min={1}
                    max={MAX_SIZE}
                    value={input.size}
                    onChange={event => setInput({ size: Number(event.target.value) })}
                />
            </div>
            <p className="muted">Play grows n from 1 up to your choice, one item at a time.</p>
        </div>
    );
}

const TOUR: Frame[] = [
    { size: 2, focus: null },
    { size: 4, focus: null },
    { size: 8, focus: null },
    { size: 8, focus: "constant" },
    { size: 8, focus: "log" },
    { size: 8, focus: "linear" },
    { size: 8, focus: "quadratic" },
];

export const bigO: Lesson<Input, Frame> = {
    id: "big-o",
    title: "Big-O Notation",
    chapterId: "foundations",
    summary: "Measure an algorithm by how its step count grows with the input size.",
    complexity: { best: "-", average: "-", worst: "-", space: "-" },
    pseudocode: [
        "first(a):",
        "    return a[0]",
        "",
        "halve(a):",
        "    while len(a) > 1: keep one half",
        "",
        "scan(a):",
        "    for x in a: look at x",
        "",
        "pairs(a):",
        "    for x in a:",
        "        for y in a: compare x, y",
    ],
    defaultInput: { size: 8 },
    makeFrames: ({ size }) =>
        Array.from({ length: size }, (_, index) => ({ size: index + 1, focus: null })),
    tourFrames: TOUR,
    steps: [
        {
            title: "Count steps, not seconds",
            short: "Count steps",
            kind: "concept",
            frame: 0,
            body: (
                <>
                    <p>
                        Seconds depend on the machine, so we count <strong>steps</strong> instead
                        and ask how that count changes with the input size <em>n</em>.
                    </p>
                    <p>
                        Here are four algorithms on just 2 items. Each small cube is one step of
                        work. They look about the same.
                    </p>
                </>
            ),
            note: { label: "NOTICE", text: "On tiny inputs, almost anything is fast." },
        },
        {
            title: "Double the input",
            short: "n = 4",
            kind: "action",
            frame: 1,
            body: (
                <p>
                    With 4 items the platforms start to separate. <code>pairs</code> already needs
                    16 steps while <code>first</code> still needs 1.
                </p>
            ),
        },
        {
            title: "Double it again",
            short: "n = 8",
            kind: "action",
            frame: 2,
            body: (
                <p>
                    At 8 items, <code>pairs</code> needs 64 steps. The gap is no longer small: it is
                    the whole story.
                </p>
            ),
        },
        {
            title: "O(1): constant",
            short: "O(1)",
            kind: "concept",
            frame: 3,
            body: (
                <p>
                    Reading the first item takes one step whether the list holds 8 items or 8
                    million. The cost never grows.
                </p>
            ),
        },
        {
            title: "O(log n): logarithmic",
            short: "O(log n)",
            kind: "concept",
            frame: 4,
            body: (
                <p>
                    Halving the list until one item is left takes 3 steps for 8 items, 4 for 16, 20
                    for a million. Doubling n adds only one step.
                </p>
            ),
        },
        {
            title: "O(n): linear",
            short: "O(n)",
            kind: "concept",
            frame: 5,
            body: (
                <p>
                    Looking at every item once means steps equal items. Double the input and you
                    double the work.
                </p>
            ),
        },
        {
            title: "O(n²): quadratic",
            short: "O(n²)",
            kind: "concept",
            frame: 6,
            body: (
                <p>
                    Comparing every item with every other item is a loop inside a loop: n × n steps.
                    Double the input and the work grows four times.
                </p>
            ),
            note: {
                label: "RULE OF THUMB",
                text: "Nested loops over the input usually mean O(n²).",
            },
        },
    ],
    activeLines: frame => GROWTHS.find(growth => growth.id === frame.focus)?.lines ?? [],
    describe: frame => {
        const counts = GROWTHS.map(growth => `${growth.name} ${growth.steps(frame.size)}`);
        return `n = ${frame.size}: ${counts.join(" · ")}`;
    },
    sideTitle: "Steps taken",
    Scene,
    Side,
    Lab,
    quiz: [
        {
            question: "An algorithm checks every pair of items. What is its growth?",
            options: ["O(n)", "O(n log n)", "O(n²)"],
            answer: 2,
            why: "Every item meets every other item: n × n comparisons.",
        },
        {
            question: "Input size doubles. How does an O(log n) algorithm's step count change?",
            options: ["It doubles", "It grows by about one step", "It stays exactly the same"],
            answer: 1,
            why: "log₂(2n) = log₂(n) + 1, so doubling adds one halving step.",
        },
        {
            question: "Why does Big-O count steps instead of measuring seconds?",
            options: [
                "Seconds depend on the machine; step growth does not",
                "Seconds are too hard to measure",
                "Steps are always faster",
            ],
            answer: 0,
            why: "The same code runs at different speeds on different hardware.",
        },
    ],
};
