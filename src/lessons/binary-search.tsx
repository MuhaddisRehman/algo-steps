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
import { SidePanel } from "../components/side-panel";
import { SHELF } from "../components/iso/shelf-geometry";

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

const PAD_X = -4;

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { values, target } = input;
    const isComparing =
        frame.middle !== null && (frame.phase === "look" || frame.phase === "found");
    const range: [number, number] | null = frame.low <= frame.high ? [frame.low, frame.high] : null;
    const isFound = frame.phase === "found";
    const targetX = isComparing && frame.middle !== null ? frame.middle * GAP : PAD_X + 0.5;
    const targetY = isComparing ? 0 : SHELF.back + 0.5;
    // it rests on its pad, hovers just above the middle block to compare, and lands once found
    let targetZ = 0.45;
    if (isComparing) targetZ = SHELF.height + (isFound ? 1 : 1.7);
    const targetBlock = (
        <Block
            key="target"
            x={targetX}
            y={targetY}
            z={targetZ}
            label={target}
            tone={isFound ? "good" : "plain"}
            enterDelay={500}
        />
    );

    return (
        <Stage label={`Binary search for ${target}`}>
            <Block
                x={PAD_X}
                y={SHELF.back}
                w={2}
                d={2}
                h={0.45}
                label="TARGET"
                labelFace="left"
                labelSize={11}
                isStatic
            />
            <Shelf count={values.length} gap={GAP} range={range} />
            {/* on its pad the target sits behind the row, so it is drawn before it there */}
            {isComparing ? null : targetBlock}
            {values.map((value, index) => {
                const isOut = !isFound && (index < frame.low || index > frame.high);
                const isMiddle =
                    frame.middle === index &&
                    frame.phase !== "go-left" &&
                    frame.phase !== "go-right";
                let tone: BlockTone = "plain";
                if (isOut && !isMiddle) tone = "faded";
                if (isMiddle) tone = frame.phase === "found" ? "good" : "tint";
                return (
                    <Block
                        key={index}
                        x={index * GAP}
                        y={isOut && !isMiddle ? -0.5 : 0}
                        z={SHELF.height + (isOut && !isMiddle ? 1 : 0)}
                        label={value}
                        tone={tone}
                        enterDelay={index * 45}
                    />
                );
            })}
            {range && frame.phase !== "found" ? (
                frame.low === frame.high ? (
                    <Tag
                        at={[frame.low * GAP + 0.5, SHELF.front, 0]}
                        text="low = high"
                        offset={[0, 46]}
                    />
                ) : (
                    <>
                        <Tag
                            at={[frame.low * GAP + 0.5, SHELF.front, 0]}
                            text="low"
                            offset={[-20, 46]}
                        />
                        <Tag
                            at={[frame.high * GAP + 0.5, SHELF.front, 0]}
                            text="high"
                            offset={[20, 46]}
                        />
                    </>
                )
            ) : null}
            {isComparing ? targetBlock : null}
            {frame.phase === "found" && frame.middle !== null ? (
                <Tag
                    at={[frame.middle * GAP + 1, 0.5, SHELF.height + 0.5]}
                    text={`found at index ${frame.middle}`}
                    offset={[90, -40]}
                    isAccent
                />
            ) : null}
            {frame.phase === "missing" ? (
                <Tag
                    at={[(values.length * GAP) / 2, 0.5, SHELF.height + 1]}
                    text={`${target} is not here`}
                    offset={[0, -80]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, frames, frameIndex, panel }: SimulationProps<Input, Frame>) {
    const remaining = Math.max(0, frame.high - frame.low + 1);
    const history = frames
        .slice(0, frameIndex + 1)
        .filter(item => item.phase === "look" && item.middle !== null)
        .map(item => input.values[item.middle as number]);
    let status = `${remaining} could still be ${input.target}`;
    if (frame.phase === "found") status = `${remaining} left, and it is the one`;
    if (frame.phase === "missing") status = "Nothing left to check";
    return (
        <>
            <SidePanel
                title="Search space"
                badge={countLabel(frame.looks, "look")}
                isHighlighted={panel === "space"}
            >
                <CellRow
                    label="Search space"
                    cells={input.values.map((value, index) => {
                        let state: CellState = "live";
                        if (frame.middle === index) {
                            state = frame.phase === "found" ? "good" : "hot";
                        } else if (index < frame.low || index > frame.high) {
                            state = "dead";
                        }
                        return { label: value, state };
                    })}
                />
                <p className="panel-status">
                    <strong key={remaining} className="tick">
                        {status}
                    </strong>
                </p>
                {history.length > 0 ? (
                    <div className="history">
                        {history.map((value, index) => (
                            <span key={index} className="history-chip">
                                {index > 0 ? <i>→</i> : null}
                                <b>{value}</b>
                            </span>
                        ))}
                    </div>
                ) : null}
            </SidePanel>
            <SidePanel title="How far it stretches" isHighlighted={panel === "stretch"}>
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
                <p className="muted">Most looks needed. Each look halves what is left.</p>
            </SidePanel>
        </>
    );
}

const DEFAULT_INPUT: Input = { values: [4, 9, 15, 21, 28, 34, 42, 51, 60], target: 34 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "binary-search");

export const binarySearch: Lesson<Input, Frame> = {
    id: "binary-search",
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
    input: DEFAULT_INPUT,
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
            kind: "step",
            badge: "Compare",
            frame: at(frame => frame.phase === "look"),
            body: (
                <p>
                    Take the middle block, index 4. It holds <strong>28</strong>. That is not 34,
                    but it is smaller than 34.
                </p>
            ),
            note: { label: "SO", text: "34 can only be to the right of 28." },
        },
        {
            title: "Drop the left half",
            panel: "space",
            short: "Drop left",
            kind: "step",
            badge: "Narrow",
            frame: at(frame => frame.phase === "go-right"),
            body: (
                <p>
                    Everything left of 28 is even smaller, so 34 cannot be there. Move{" "}
                    <code>low</code> past the middle. One look removed five blocks.
                </p>
            ),
            note: { label: "NOTICE", text: "Every look throws away half of what is left." },
        },
        {
            title: "Middle again",
            short: "Middle again",
            kind: "step",
            badge: "Compare",
            frame: at(frame => frame.phase === "look" && frame.looks === 2),
            body: (
                <p>
                    Four blocks remain. Their middle is index 6, holding <strong>42</strong>. Now
                    the middle is too big.
                </p>
            ),
            note: { label: "NOTICE", text: "The same rule works in both directions." },
        },
        {
            title: "Drop the right half",
            short: "Drop right",
            kind: "step",
            badge: "Narrow",
            frame: at(frame => frame.phase === "go-left"),
            body: (
                <p>
                    Everything right of 42 is bigger still. Move <code>high</code> below the middle.
                    One candidate is left.
                </p>
            ),
        },
        {
            title: "Found it",
            panel: "space",
            short: "Found",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    The middle of the last range is index 5, and it holds <strong>34</strong>. Three
                    looks instead of six for a left-to-right scan.
                </p>
            ),
            note: { label: "COMPARE", text: "Scanning grows with n. Halving grows with log n." },
        },
        {
            title: "Why it is fast",
            panel: "stretch",
            short: "Why fast",
            kind: "cost",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Each look halves the range, so the number of looks grows with log₂ n. A billion
                    sorted items need at most 30 looks. That is <strong>O(log n)</strong>.
                </p>
            ),
            note: {
                label: "SCALE",
                text: "Doubling the data adds just one more look.",
                tone: "scale",
            },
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
    Scene,
    Side,
};
