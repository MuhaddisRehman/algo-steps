import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { viewFor } from "../lib/iso";
import { Tag } from "../components/iso/tag";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";
import { ChartIcon, LayersIcon } from "../components/icons";

type Operation =
    | { kind: "set"; bit: number }
    | { kind: "clear"; bit: number }
    | { kind: "test"; bit: number }
    | { kind: "shift" };

type Input = { start: number; operations: Operation[] };

type Phase = "start" | "mask" | "apply" | "shift";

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
    if (operation.kind === "shift") return 0;
    const single = 1 << operation.bit;
    return operation.kind === "clear" ? ~single & 0xff : single;
}

function apply(value: number, operation: Operation): number {
    if (operation.kind === "set") return value | maskFor(operation);
    if (operation.kind === "clear") return value & maskFor(operation);
    if (operation.kind === "shift") return (value << 1) & 0xff;
    return value;
}

function makeFrames({ start, operations }: Input): Frame[] {
    let value = start;
    const frames: Frame[] = [{ value, mask: null, phase: "start", operation: null, isOn: null }];
    for (const operation of operations) {
        if (operation.kind === "shift") {
            value = apply(value, operation);
            frames.push({ value, mask: null, phase: "shift", operation, isOn: null });
            continue;
        }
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
    if (operation.kind === "shift") return "value << 1";
    const symbol = { set: "|", clear: "&", test: "&" }[operation.kind];
    return `value ${symbol} ${binary(maskFor(operation))}`;
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const view = viewFor(
        [{ x: -0.4, y: MASK_Y - 0.4, z: 0, w: BITS * GAP + 0.4, d: 4.4, h: 1.6 }],
        50,
        50
    );
    const bitX = (bit: number) => (BITS - 1 - bit) * GAP;
    const activeBit =
        frame.operation && frame.operation.kind !== "shift" ? frame.operation.bit : null;
    return (
        <Stage view={view} label="Eight bits of one byte" caption="tall block = 1, flat block = 0">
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
                icon={<LayersIcon size={15} />}
                isHighlighted={panel === "binary"}
            >
                <div className="stat-row is-active">
                    <span>value</span>
                    <span key={frame.value} className="stat-value tick">
                        {binary(frame.value)}
                    </span>
                </div>
                <div className="stat-row">
                    <span>mask</span>
                    <span className="stat-value">
                        {frame.mask === null ? "–" : binary(frame.mask)}
                    </span>
                </div>
                <p className="muted" style={{ marginTop: 8 }}>
                    {describe(frame.operation) || "A byte: eight switches."}
                </p>
            </SidePanel>
            <SidePanel
                title="Cheat sheet"
                icon={<ChartIcon size={15} />}
                isHighlighted={panel === "tricks"}
            >
                {[
                    ["Turn bit k on", "x | (1 << k)"],
                    ["Turn bit k off", "x & ~(1 << k)"],
                    ["Is bit k on?", "x & (1 << k)"],
                    ["Double", "x << 1"],
                ].map(([name, code]) => (
                    <div className="stat-row" key={name}>
                        <span>{name}</span>
                        <span className="stat-value">{code}</span>
                    </div>
                ))}
            </SidePanel>
        </>
    );
}

function linesFor(frame: Frame): number[] {
    if (!frame.operation) return [1];
    if (frame.operation.kind === "shift") return [8];
    const base = { set: 2, clear: 4, test: 6 }[frame.operation.kind];
    return frame.phase === "mask" ? [base] : [base + 1];
}

export const bitsAndMasks: Lesson<Input, Frame> = {
    id: "bits-and-masks",
    pseudocode: [
        "x = 0b00101100          # 44",
        "mask = 1 << 0",
        "x = x | mask            # set bit 0",
        "mask = ~(1 << 3)",
        "x = x & mask            # clear bit 3",
        "mask = 1 << 5",
        "on = (x & mask) != 0    # test bit 5",
        "x = x << 1              # shift left",
    ],
    input: {
        start: 44,
        operations: [
            { kind: "set", bit: 0 },
            { kind: "clear", bit: 3 },
            { kind: "test", bit: 5 },
            { kind: "shift" },
        ],
    },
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
            title: "Pick bits with a mask",
            short: "Mask",
            kind: "concept",
            frame: 1,
            body: (
                <p>
                    A <strong>mask</strong> is a second number with 1s only where we want to act. To
                    touch bit 0, the mask is 1 {"<<"} 0.
                </p>
            ),
            note: { label: "NOTICE", text: "One instruction works on all eight bits at once." },
        },
        {
            title: "OR turns a bit on",
            short: "Set",
            kind: "step",
            frame: 2,
            body: (
                <p>
                    x | mask keeps every bit that was on and switches on the masked bit. 44 becomes{" "}
                    <strong>45</strong>.
                </p>
            ),
        },
        {
            title: "AND with a hole turns a bit off",
            short: "Clear",
            kind: "step",
            frame: 4,
            body: (
                <p>
                    The mask ~(1 {"<<"} 3) is all 1s except at bit 3. AND keeps everything else and
                    forces bit 3 to 0: 45 becomes <strong>37</strong>.
                </p>
            ),
        },
        {
            title: "AND reads a single bit",
            short: "Test",
            kind: "step",
            frame: 6,
            panel: "tricks",
            body: (
                <p>
                    x & (1 {"<<"} 5) is zero unless bit 5 is on. Here it is 32, not zero, so bit 5
                    is on.
                </p>
            ),
        },
        {
            title: "Shift moves every bit",
            short: "Shift",
            kind: "step",
            frame: 7,
            body: (
                <p>
                    x {"<<"} 1 slides every bit one place left, which doubles the number: 37 becomes{" "}
                    <strong>74</strong>.
                </p>
            ),
        },
        {
            title: "Constant time, tiny space",
            short: "Cost",
            kind: "cost",
            frame: 7,
            panel: "tricks",
            body: (
                <p>
                    Each operation is a single CPU instruction: <strong>O(1)</strong>. Eight
                    yes-or-no flags fit in one byte.
                </p>
            ),
            note: {
                label: "SCALE",
                text: "A 64-bit integer holds a set of up to 64 items, and AND and OR work on all of them in one step.",
                tone: "scale",
            },
        },
    ],
    activeLines: linesFor,
    Scene,
    Side,
};
