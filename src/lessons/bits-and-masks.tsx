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
    | { kind: "set"; bit: number }
    | { kind: "clear"; bit: number }
    | { kind: "test"; bit: number }
    | { kind: "toggle"; bit: number };

type Input = { start: number; operations: Operation[] };

type Phase = "start" | "mask" | "apply";

type Frame = {
    value: number;
    mask: number | null;
    phase: Phase;
    operation: Operation | null;
    /** Result of a test, when the operation is a test. */
    isOn: boolean | null;
};

const BITS = 8;
const GAP = 1.2;
const MASK_Y = -2.2;

function maskFor(operation: Operation): number {
    const single = 1 << operation.bit;
    return operation.kind === "clear" ? ~single & 0xff : single;
}

function apply(value: number, operation: Operation): number {
    if (operation.kind === "set") return value | maskFor(operation);
    if (operation.kind === "clear") return value & maskFor(operation);
    if (operation.kind === "toggle") return value ^ maskFor(operation);
    return value;
}

function makeFrames({ start, operations }: Input): Frame[] {
    let value = start;
    const frames: Frame[] = [{ value, mask: null, phase: "start", operation: null, isOn: null }];
    for (const operation of operations) {
        const mask = maskFor(operation);
        frames.push({ value, mask, phase: "mask", operation, isOn: null });
        const isOn = operation.kind === "test" ? (value & mask) !== 0 : null;
        value = apply(value, operation);
        frames.push({ value, mask, phase: "apply", operation, isOn });
    }
    return frames;
}

const binary = (value: number) => value.toString(2).padStart(BITS, "0");

function describe(operation: Operation | null): string {
    if (!operation) return "";
    const symbol = { set: "|", clear: "&", test: "&", toggle: "^" }[operation.kind];
    return `value ${symbol} ${binary(maskFor(operation))}`;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const bitX = (bit: number) => (BITS - 1 - bit) * GAP;
    const activeBit = frame.operation ? frame.operation.bit : null;
    return (
        <Stage label="Eight bits of one byte" caption="tall block = 1, flat block = 0">
            {Array.from({ length: BITS }, (_, bit) => (
                <FloorText
                    key={`place-${bit}`}
                    at={[bitX(bit) + 0.5, 1.6, 0]}
                    text={String(2 ** bit)}
                    size={12}
                    isAccent={activeBit === bit}
                />
            ))}
            {frame.mask !== null
                ? Array.from({ length: BITS }, (_, bit) => {
                      const isOne = (frame.mask as number) & (1 << bit);
                      return (
                          <Block
                              key={`mask-${bit}`}
                              x={bitX(bit)}
                              y={MASK_Y}
                              w={1}
                              d={1}
                              h={isOne ? 0.6 : 0.15}
                              tone={isOne ? "tint" : "faded"}
                              label={isOne ? 1 : 0}
                              labelSize={14}
                              enterDelay={bit * 30}
                          />
                      );
                  })
                : null}
            {Array.from({ length: BITS }, (_, bit) => {
                const isOne = (frame.value & (1 << bit)) !== 0;
                let tone: BlockTone = isOne ? "plain" : "faded";
                if (activeBit === bit)
                    tone = frame.phase === "apply" ? (isOne ? "good" : "dark") : "hot";
                return (
                    <Block
                        key={`bit-${bit}`}
                        x={bitX(bit)}
                        y={0}
                        w={1}
                        d={1}
                        h={isOne ? 1.1 : 0.2}
                        label={isOne ? 1 : 0}
                        tone={tone}
                    />
                );
            })}
            {frame.operation ? (
                <Tag
                    at={[activeBit === null ? bitX(0) + 1 : bitX(activeBit) + 1, 0.5, 1.1]}
                    text={
                        frame.isOn === null
                            ? describe(frame.operation)
                            : `bit ${activeBit} is ${frame.isOn ? "on" : "off"}`
                    }
                    offset={[60, -70]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="In binary"
                badge={`= ${frame.value}`}
                isHighlighted={panel === "binary"}
            >
                <StatRow label="value" value={binary(frame.value)} tickOn={frame.value} isActive />
                <StatRow label="mask" value={frame.mask === null ? "–" : binary(frame.mask)} />
                <p className="muted" style={{ marginTop: 8 }}>
                    {describe(frame.operation) || "A byte: eight switches."}
                </p>
            </SidePanel>
            <SidePanel title="Cheat sheet" isHighlighted={panel === "tricks"}>
                {[
                    ["Turn bit k on", "x | (1 << k)"],
                    ["Turn bit k off", "x & ~(1 << k)"],
                    ["Is bit k on?", "x & (1 << k)"],
                    ["Flip bit k", "x ^ (1 << k)"],
                ].map(([name, code]) => (
                    <StatRow key={name} label={name} value={code} />
                ))}
            </SidePanel>
        </>
    );
}

function linesFor(frame: Frame): number[] {
    if (!frame.operation) return [1];
    const base = { test: 2, set: 4, clear: 6, toggle: 8 }[frame.operation.kind];
    return frame.phase === "mask" ? [base] : [base + 1];
}

const DEFAULT_INPUT: Input = {
    start: 44,
    operations: [
        { kind: "test", bit: 5 },
        { kind: "set", bit: 0 },
        { kind: "clear", bit: 3 },
        { kind: "toggle", bit: 6 },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "bits-and-masks");

export const bitsAndMasks: Lesson<Input, Frame> = {
    id: "bits-and-masks",
    pseudocode: [
        "x = 0b00101100          # 44",
        "mask = 1 << 5",
        "on = (x & mask) != 0    # test bit 5",
        "mask = 1 << 0",
        "x = x | mask            # set bit 0",
        "mask = ~(1 << 3)",
        "x = x & mask            # clear bit 3",
        "mask = 1 << 6",
        "x = x ^ mask            # flip bit 6",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A number is a row of switches",
            short: "Bits",
            kind: "concept",
            frame: 0,
            panel: "binary",
            body: (
                <p>
                    44 in binary is 00101100. Each block is one bit, and each place is worth double
                    the one to its right: 32 + 8 + 4 = 44.
                </p>
            ),
        },
        {
            title: "A mask points at one bit",
            short: "Test",
            kind: "step",
            badge: "Test",
            frame: at(frame => frame.phase === "apply" && frame.operation?.kind === "test"),
            body: (
                <p>
                    A <strong>mask</strong> is a second number with a 1 only where we want to look.
                    x & (1 {"<<"} 5) is zero unless bit 5 is on. Here it is 32, so bit 5 is on.
                </p>
            ),
        },
        {
            title: "OR switches a bit on",
            short: "Set",
            kind: "step",
            badge: "Set",
            frame: at(frame => frame.phase === "apply" && frame.operation?.kind === "set"),
            body: (
                <p>
                    x | mask keeps every bit that was on and switches on the masked bit. 44 becomes{" "}
                    <strong>45</strong>.
                </p>
            ),
        },
        {
            title: "AND with the opposite switches it off",
            short: "Clear",
            kind: "step",
            badge: "Clear",
            frame: at(frame => frame.phase === "apply" && frame.operation?.kind === "clear"),
            body: (
                <p>
                    The mask ~(1 {"<<"} 3) is all 1s except at bit 3. AND keeps everything else and
                    forces bit 3 to 0: 45 becomes <strong>37</strong>.
                </p>
            ),
        },
        {
            title: "XOR flips",
            short: "Toggle",
            kind: "step",
            badge: "Toggle",
            frame: TOUR.length - 1,
            panel: "tricks",
            body: (
                <p>
                    x ^ mask turns the masked bit over: a 0 becomes 1 and a 1 becomes 0. Bit 6 was
                    off, so 37 becomes <strong>101</strong>. Doing it again would undo it.
                </p>
            ),
        },
        {
            title: "Eight answers in a byte",
            short: "Cost",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "binary",
            body: (
                <p>
                    One byte holds eight yes-or-no flags, and each test, set, clear or flip is a
                    single CPU instruction: <strong>O(1)</strong>.
                </p>
            ),
            note: {
                label: "COST",
                text: "A 64-bit integer holds a set of up to 64 items, and AND and OR work on all of them in one step.",
                tone: "scale",
            },
        },
    ],
    activeLines: linesFor,
    Scene,
    Side,
};
