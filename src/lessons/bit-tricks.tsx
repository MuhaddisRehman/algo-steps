import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";

type Operation =
    | { kind: "load"; value: number }
    | { kind: "shift-left"; by: number }
    | { kind: "shift-right"; by: number }
    | { kind: "minus-one" }
    | { kind: "and-minus-one" };

type Input = { operations: Operation[] };

type Frame = {
    value: number;
    /** A second byte drawn behind, such as x − 1. */
    second: number | null;
    operation: Operation;
    /** Bits pushed off the right end by the last shift, leftmost first. */
    fallen: number[];
    /** Bits that changed in the last step. */
    changed: number;
};

const BITS = 8;
const GAP = 1.2;
const SECOND_Y = -2.4;

const binary = (value: number) => value.toString(2).padStart(BITS, "0");

function makeFrames({ operations }: Input): Frame[] {
    const frames: Frame[] = [];
    let value = 0;
    for (const operation of operations) {
        const before = value;
        let second: number | null = null;
        let fallen: number[] = [];
        if (operation.kind === "load") value = operation.value;
        if (operation.kind === "shift-left") value = (value << operation.by) & 0xff;
        if (operation.kind === "shift-right") {
            fallen = Array.from(
                { length: operation.by },
                (_, index) => (value >> (operation.by - 1 - index)) & 1
            );
            value >>= operation.by;
        }
        if (operation.kind === "minus-one") second = value - 1;
        if (operation.kind === "and-minus-one") {
            second = value - 1;
            value &= value - 1;
        }
        const changed =
            operation.kind === "minus-one" ? value ^ (second as number) : value ^ before;
        frames.push({ value, second, operation, fallen, changed });
    }
    return frames;
}

function describe(frame: Frame): string {
    const { operation } = frame;
    if (operation.kind === "load") return `x = ${frame.value}`;
    if (operation.kind === "shift-left") return `x << ${operation.by} = ${frame.value}`;
    if (operation.kind === "shift-right") return `x >> ${operation.by} = ${frame.value}`;
    if (operation.kind === "minus-one") return `x − 1 = ${frame.second}`;
    return `x & (x − 1) = ${frame.value}`;
}

function ByteRow({
    value,
    y,
    changed,
    tone,
}: {
    value: number;
    y: number;
    changed: number;
    tone: BlockTone;
}) {
    return (
        <>
            {Array.from({ length: BITS }, (_, bit) => {
                const isOne = (value & (1 << bit)) !== 0;
                const isChanged = (changed & (1 << bit)) !== 0;
                return (
                    <Block
                        key={`bit-${y}-${bit}`}
                        x={(BITS - 1 - bit) * GAP}
                        y={y}
                        w={1}
                        d={1}
                        h={isOne ? 1.1 : 0.2}
                        label={isOne ? 1 : 0}
                        tone={isChanged ? "hot" : isOne ? tone : "faded"}
                    />
                );
            })}
        </>
    );
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const isTrick =
        frame.operation.kind === "minus-one" || frame.operation.kind === "and-minus-one";
    return (
        <Stage label="Eight bits of one byte" caption="tall block = 1, flat block = 0">
            {Array.from({ length: BITS }, (_, bit) => (
                <FloorText
                    key={`place-${bit}`}
                    at={[(BITS - 1 - bit) * GAP + 0.5, 1.6, 0]}
                    text={String(2 ** bit)}
                    size={12}
                />
            ))}
            {frame.second !== null ? (
                <>
                    <ByteRow
                        value={frame.second}
                        y={SECOND_Y}
                        changed={frame.operation.kind === "minus-one" ? frame.changed : 0}
                        tone="tint"
                    />
                    <FloorText at={[-1.3, SECOND_Y + 0.5, 0]} text="x − 1" size={13} />
                </>
            ) : null}
            <ByteRow
                value={frame.value}
                y={0}
                changed={isTrick && frame.operation.kind === "minus-one" ? 0 : frame.changed}
                tone="plain"
            />
            <FloorText at={[-1.3, 0.5, 0]} text="x" size={13} />
            {frame.fallen.map((bit, index) => (
                <Block
                    key={`fallen-${index}`}
                    x={(BITS + index) * GAP + 0.4}
                    y={0.4}
                    z={-0.05}
                    w={1}
                    d={1}
                    h={bit ? 1.1 : 0.2}
                    label={bit}
                    tone="ghost"
                />
            ))}
            {frame.fallen.length > 0 ? (
                <FloorText at={[(BITS + 0.5) * GAP + 0.4, 2, 0]} text="lost" size={13} isAccent />
            ) : null}
            <Tag
                at={[(BITS - 1) * GAP + 1, 0.5, 1.1]}
                text={describe(frame)}
                offset={[70, -80]}
                isAccent
            />
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel title="The byte" badge={`= ${frame.value}`} isHighlighted={panel === "byte"}>
                <StatRow label="x" value={binary(frame.value)} tickOn={frame.value} isActive />
                <StatRow label="x − 1" value={frame.second === null ? "–" : binary(frame.second)} />
                <p className="muted" style={{ marginTop: 8 }}>
                    {describe(frame)}
                </p>
            </SidePanel>
            <SidePanel title="Cheat sheet" isHighlighted={panel === "tricks"}>
                {[
                    ["Times 2ᵏ", "x << k"],
                    ["Divide by 2ᵏ", "x >> k"],
                    ["Drop the lowest 1", "x & (x − 1)"],
                    ["Power of two?", "x & (x − 1) == 0"],
                ].map(([name, code]) => (
                    <StatRow key={name} label={name} value={code} />
                ))}
            </SidePanel>
        </>
    );
}

const KIND_LINES: Record<Operation["kind"], number[]> = {
    load: [1],
    "shift-left": [2],
    "shift-right": [3],
    "minus-one": [5],
    "and-minus-one": [6],
};

const DEFAULT_INPUT: Input = {
    operations: [
        { kind: "load", value: 12 },
        { kind: "shift-left", by: 1 },
        { kind: "shift-right", by: 2 },
        { kind: "shift-right", by: 2 },
        { kind: "load", value: 44 },
        { kind: "minus-one" },
        { kind: "and-minus-one" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "bit-tricks");

export const bitTricks: Lesson<Input, Frame> = {
    id: "bit-tricks",
    pseudocode: [
        "x = 12                 # 00001100",
        "x = x << 1             # 24: times two",
        "x = x >> 2             # 6, then 1: divide by four",
        "x = 44                 # 00101100",
        "y = x - 1              # 43: lowest 1 and below flip",
        "x = x & y              # 40: lowest 1 is gone",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Every place is worth double",
            short: "Recap",
            kind: "concept",
            badge: "Recap",
            frame: 0,
            panel: "byte",
            body: (
                <p>
                    12 in binary is 00001100: 8 + 4. Each place is worth twice the one to its right.
                    That one fact explains every trick in this lesson.
                </p>
            ),
        },
        {
            title: "Shift left to double",
            short: "<< 1",
            kind: "step",
            badge: "Shift",
            frame: at(frame => frame.operation.kind === "shift-left"),
            body: (
                <p>
                    x {"<<"} 1 slides every bit one place left and puts a 0 on the right. Each 1 now
                    sits on a place worth double, so the whole number doubles: 12 becomes{" "}
                    <strong>24</strong>.
                </p>
            ),
        },
        {
            title: "Shift right to halve",
            short: ">> 2",
            kind: "step",
            badge: "Shift",
            frame: at(frame => frame.operation.kind === "shift-right"),
            body: (
                <p>
                    x {">>"} 2 slides every bit two places right, halving twice: 24 becomes{" "}
                    <strong>6</strong>. The two 0s that slid off the end were worth nothing.
                </p>
            ),
        },
        {
            title: "What falls off the end",
            short: "Lost bits",
            kind: "warning",
            badge: "Shift",
            frame: at(frame => frame.operation.kind === "shift-right" && frame.value === 1),
            body: (
                <p>
                    Shift 6 (110) right by two again. The bits 1 and 0 fall off and are gone, and 1
                    is left. A right shift divides and <strong>rounds down</strong>: 6 ÷ 4 = 1.5
                    becomes 1.
                </p>
            ),
        },
        {
            title: "One less than a number",
            short: "x − 1",
            kind: "step",
            badge: "Trick",
            frame: at(frame => frame.operation.kind === "minus-one"),
            body: (
                <p>
                    Take x = 44, 00101100, and subtract one. The lowest 1 turns into 0 and every 0
                    below it turns into 1: 00101011 is 43. Everything above the lowest 1 is
                    untouched.
                </p>
            ),
        },
        {
            title: "AND them, and the lowest 1 is gone",
            short: "x & (x − 1)",
            kind: "step",
            badge: "Trick",
            frame: at(frame => frame.operation.kind === "and-minus-one"),
            panel: "tricks",
            body: (
                <p>
                    x & (x − 1) keeps only the bits the two agree on. Above the lowest 1 they agree;
                    from there down they never both have a 1. The result, <strong>40</strong>, is x
                    with its lowest 1 removed.
                </p>
            ),
        },
        {
            title: "Two things that buys",
            short: "Uses",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "tricks",
            body: (
                <p>
                    A power of two has a single 1, so x & (x − 1) is 0 exactly for powers of two.
                    And repeating the trick until x is 0 counts the 1s, one loop per 1 bit.
                </p>
            ),
            note: {
                label: "GOOD TO KNOW",
                text: "Each of these is one CPU instruction, O(1), which is why they show up in hashing, graphics and compression.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame =>
        frame.operation.kind === "load" && frame.value === 44
            ? [4]
            : KIND_LINES[frame.operation.kind],
    Scene,
    Side,
};
