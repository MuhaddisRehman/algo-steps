import type { Lesson, LabProps, SimulationProps } from "./types";
import type { Box } from "../lib/iso";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { FloorText } from "../components/iso/floor-text";

type Input = { values: number[]; target: number };

type Phase = "start" | "look" | "go-right" | "go-left" | "found" | "missing";

type Frame = { low: number; high: number; middle: number | null; phase: Phase; looks: number };

const GAP = 1.2;

function makeFrames({ values, target }: Input): Frame[] {
    const frames: Frame[] = [];
    let low = 0;
    let high = values.length - 1;
    let looks = 0;
    frames.push({ low, high, middle: null, phase: "start", looks });

    while (low <= high) {
        const middle = Math.floor((low + high) / 2);
        looks += 1;
        frames.push({ low, high, middle, phase: "look", looks });
        if (values[middle] === target) {
            frames.push({ low, high, middle, phase: "found", looks });
            return frames;
        }
        if (values[middle] < target) {
            low = middle + 1;
            frames.push({ low, high, middle, phase: "go-right", looks });
        } else {
            high = middle - 1;
            frames.push({ low, high, middle, phase: "go-left", looks });
        }
    }
    frames.push({ low, high, middle: null, phase: "missing", looks });
    return frames;
}

function looksNeeded(count: number): number {
    return Math.ceil(Math.log2(count + 1));
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { values, target } = input;
    const shelf: Box = { x: -0.4, y: -0.3, z: 0, w: values.length * GAP + 0.6, d: 1.6, h: 0.5 };
    const view = viewFor([shelf, { x: -3.6, y: 0, z: 0, w: 1.6, d: 1.6, h: 2.6 }], 50, 30);

    return (
        <Stage view={view} label={`Binary search for ${target}`}>
            <Block
                x={-3.6}
                y={0}
                w={1.6}
                d={1.6}
                h={0.4}
                tone="dark"
                label="TARGET"
                labelFace="left"
                labelSize={11}
            />
            <Block x={-3.3} y={0.3} z={1.2} label={target} />

            <Block {...shelf} tone="dark" />
            {values.map((value, index) => {
                const isOut = index < frame.low || index > frame.high;
                const isMiddle = frame.middle === index;
                const isFound = isMiddle && frame.phase === "found";
                let tone: "plain" | "hot" | "good" | "dark" = "plain";
                if (isFound) tone = "good";
                else if (isMiddle) tone = "hot";
                else if (isOut) tone = "dark";
                return (
                    <Block
                        key={index}
                        x={index * GAP}
                        y={0}
                        z={0.5 + (isMiddle ? 0.7 : 0) - (isOut && !isMiddle ? 0.35 : 0)}
                        label={value}
                        opacity={isOut && !isMiddle ? 0.35 : 1}
                        tone={tone}
                    />
                );
            })}
            {values.map((_, index) => (
                <FloorText key={index} at={[index * GAP + 0.5, 2, 0]} text={String(index)} />
            ))}
            {frame.phase !== "missing" && frame.low <= frame.high ? (
                frame.low === frame.high ? (
                    <FloorText at={[frame.low * GAP + 0.5, 2.9, 0]} text="low = high" isAccent />
                ) : (
                    <>
                        <FloorText at={[frame.low * GAP + 0.5, 2.8, 0]} text="low" isAccent />
                        <FloorText at={[frame.high * GAP + 0.5, 2.8, 0]} text="high" isAccent />
                    </>
                )
            ) : null}
            {frame.middle !== null ? (
                <Tag
                    at={[frame.middle * GAP + 0.5, 0.5, 2.2]}
                    text={
                        frame.phase === "found"
                            ? `found at index ${frame.middle}`
                            : `middle = ${values[frame.middle]}`
                    }
                    offset={[0, -46]}
                    isAccent
                />
            ) : null}
            {frame.phase === "missing" ? (
                <Tag
                    at={[(values.length * GAP) / 2, 0.5, 1]}
                    text={`${target} is not here`}
                    offset={[0, -70]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame }: SimulationProps<Input, Frame>) {
    const remaining = Math.max(0, frame.high - frame.low + 1);
    return (
        <>
            <div className="cells" aria-label="Search space">
                {input.values.map((value, index) => {
                    const isOut = index < frame.low || index > frame.high;
                    let state = "is-live";
                    if (frame.middle === index) state = "is-hot";
                    else if (isOut) state = "is-dead";
                    return (
                        <span key={index} className={`cell ${state}`}>
                            {value}
                        </span>
                    );
                })}
            </div>
            <p className="muted" style={{ marginTop: 10 }}>
                <strong style={{ fontSize: 18, color: "var(--text)" }}>{remaining}</strong> of{" "}
                {input.values.length} could still be the target · {frame.looks} look
                {frame.looks === 1 ? "" : "s"} so far
            </p>
            <h2 style={{ marginTop: 14 }}>How far it stretches</h2>
            {[9, 1_000, 1_000_000, 1_000_000_000].map(count => (
                <div className="bar-row" key={count}>
                    <span>{count.toLocaleString()} items</span>
                    <div className="bar-track">
                        <div
                            className="bar-fill"
                            style={{ width: `${(looksNeeded(count) / 30) * 100}%` }}
                        />
                    </div>
                    <span className="stat-value">{looksNeeded(count)}</span>
                </div>
            ))}
            <p className="muted">Most looks binary search needs. Each look halves what is left.</p>
        </>
    );
}

function randomSortedValues(): number[] {
    const picked = new Set<number>();
    while (picked.size < 9) picked.add(1 + Math.floor(Math.random() * 70));
    return [...picked].sort((left, right) => left - right);
}

function Lab({ input, setInput }: LabProps<Input>) {
    const absent = [0, 1, 2, 3, 5, 7].find(candidate => !input.values.includes(candidate)) ?? 99;
    return (
        <div className="lab-controls">
            <div className="lab-row">
                <label>Target</label>
                {input.values.map(value => (
                    <button
                        key={value}
                        className="button button-small"
                        aria-pressed={input.target === value}
                        onClick={() => setInput({ ...input, target: value })}
                    >
                        {value}
                    </button>
                ))}
                <button
                    className="button button-small"
                    aria-pressed={!input.values.includes(input.target)}
                    onClick={() => setInput({ ...input, target: absent })}
                >
                    {absent} (absent)
                </button>
            </div>
            <div className="lab-row">
                <label>Shelf</label>
                <button
                    className="button button-small"
                    onClick={() => {
                        const values = randomSortedValues();
                        setInput({
                            values,
                            target: values[Math.floor(Math.random() * values.length)],
                        });
                    }}
                >
                    New random numbers
                </button>
            </div>
        </div>
    );
}

const DEFAULT_INPUT: Input = { values: [4, 9, 15, 21, 28, 34, 42, 51, 60], target: 34 };

export const binarySearch: Lesson<Input, Frame> = {
    id: "binary-search",
    title: "Binary Search",
    chapterId: "searching",
    summary: "Find a value in sorted data by halving the search space each look.",
    complexity: { best: "O(1)", average: "O(log n)", worst: "O(log n)", space: "O(1)" },
    pseudocode: [
        "binary_search(a, target):",
        "    low = 0, high = len(a) - 1",
        "    while low <= high:",
        "        mid = (low + high) // 2",
        "        if a[mid] == target: return mid",
        "        if a[mid] < target: low = mid + 1",
        "        else: high = mid - 1",
        "    return not found",
    ],
    defaultInput: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A sorted row",
            short: "A sorted row",
            kind: "concept",
            frame: 0,
            body: (
                <>
                    <p>
                        Nine numbers sit on a shelf, smallest to largest. We want to know where{" "}
                        <strong>34</strong> is.
                    </p>
                    <p>
                        We could check every block from the left. Because the row is sorted, one
                        look can tell us much more than "yes" or "no".
                    </p>
                </>
            ),
            note: {
                label: "NEEDS",
                text: "Binary search only works on sorted data.",
                tone: "warn",
            },
        },
        {
            title: "Look in the middle",
            short: "Middle",
            kind: "action",
            frame: 1,
            body: (
                <p>
                    Take the middle block, index 4. It holds <strong>28</strong>. That is not 34,
                    but it is smaller than 34.
                </p>
            ),
        },
        {
            title: "Drop the left half",
            short: "Drop left",
            kind: "action",
            frame: 2,
            body: (
                <p>
                    Everything left of 28 is even smaller, so 34 cannot be there. Move{" "}
                    <code>low</code> past the middle. One look removed five blocks.
                </p>
            ),
            note: { label: "KEY IDEA", text: "Every look throws away half of what is left." },
        },
        {
            title: "Middle again",
            short: "Middle again",
            kind: "action",
            frame: 3,
            body: (
                <p>
                    Four blocks remain. Their middle is index 6, holding <strong>42</strong>. Now
                    the middle is too big.
                </p>
            ),
        },
        {
            title: "Drop the right half",
            short: "Drop right",
            kind: "action",
            frame: 4,
            body: (
                <p>
                    Everything right of 42 is bigger still. Move <code>high</code> below the middle.
                    One candidate is left.
                </p>
            ),
        },
        {
            title: "Found it",
            short: "Found",
            kind: "result",
            frame: 6,
            body: (
                <p>
                    The middle of the last range is index 5, and it holds <strong>34</strong>. Three
                    looks instead of six for a left-to-right scan.
                </p>
            ),
        },
        {
            title: "Why it is fast",
            short: "Why fast",
            kind: "concept",
            frame: 6,
            body: (
                <p>
                    Each look halves the range, so the number of looks grows with log₂ n. A billion
                    sorted items need at most 30 looks. That is <strong>O(log n)</strong>.
                </p>
            ),
        },
    ],
    activeLines: frame =>
        ({
            start: [1, 2],
            look: [3, 4, 5],
            "go-right": [6],
            "go-left": [7],
            found: [5],
            missing: [8],
        })[frame.phase],
    describe: frame =>
        ({
            start: "Start with the whole shelf: low at the first block, high at the last.",
            look: `Look at the middle block (index ${frame.middle}).`,
            "go-right": `Middle is too small. Move low to ${frame.low}.`,
            "go-left": `Middle is too big. Move high to ${frame.high}.`,
            found: `Found the target at index ${frame.middle} after ${frame.looks} looks.`,
            missing: `low passed high after ${frame.looks} looks: the target is not on the shelf.`,
        })[frame.phase],
    sideTitle: "Search space",
    Scene,
    Side,
    Lab,
    quiz: [
        {
            question: "What must be true about the data before binary search works?",
            options: ["It has no duplicates", "It is sorted", "Its length is a power of two"],
            answer: 1,
            why: "Halving only works if one comparison tells you which side the target is on.",
        },
        {
            question: "About how many looks does binary search need for 1,000,000 sorted items?",
            options: ["20", "1,000", "500,000"],
            answer: 0,
            why: "log₂(1,000,000) ≈ 20, because each look halves the range.",
        },
        {
            question: "The middle value is smaller than the target. What moves?",
            options: ["high = mid - 1", "low = mid + 1", "Both pointers"],
            answer: 1,
            why: "The target must be to the right, so the left half (including mid) is dropped.",
        },
    ],
};
