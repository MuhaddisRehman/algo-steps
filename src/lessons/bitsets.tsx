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
    | { kind: "add"; member: number }
    | { kind: "remove"; member: number }
    | { kind: "has"; member: number }
    | { kind: "and" }
    | { kind: "or" };

type Input = { first: number[]; second: number[]; operations: Operation[] };

type Phase = "start" | "change" | "second" | "combine";

type Frame = {
    first: number;
    second: number | null;
    result: number | null;
    phase: Phase;
    operation: Operation | null;
    /** Answer of the last look-up. */
    isMember: boolean | null;
};

const BITS = 8;
const GAP = 1.2;
const ROW_GAP = 2.4;

const maskOf = (members: number[]) => members.reduce((mask, member) => mask | (1 << member), 0);
const membersOf = (mask: number) =>
    Array.from({ length: BITS }, (_, bit) => bit).filter(bit => mask & (1 << bit));
const setText = (mask: number) => `{${membersOf(mask).join(", ")}}`;
const binary = (mask: number) => mask.toString(2).padStart(BITS, "0");

function makeFrames({ first, second, operations }: Input): Frame[] {
    const frames: Frame[] = [];
    let a = maskOf(first);
    let b: number | null = null;
    frames.push({
        first: a,
        second: b,
        result: null,
        phase: "start",
        operation: null,
        isMember: null,
    });
    for (const operation of operations) {
        if (operation.kind === "add") a |= 1 << operation.member;
        if (operation.kind === "remove") a &= ~(1 << operation.member);
        if (operation.kind === "add" || operation.kind === "remove" || operation.kind === "has") {
            const isMember = operation.kind === "has" ? (a & (1 << operation.member)) !== 0 : null;
            frames.push({
                first: a,
                second: b,
                result: null,
                phase: "change",
                operation,
                isMember,
            });
            continue;
        }
        if (b === null) {
            b = maskOf(second);
            frames.push({
                first: a,
                second: b,
                result: null,
                phase: "second",
                operation: null,
                isMember: null,
            });
        }
        const result = operation.kind === "and" ? a & b : a | b;
        frames.push({ first: a, second: b, result, phase: "combine", operation, isMember: null });
    }
    return frames;
}

function describe(frame: Frame): string {
    const { operation } = frame;
    if (frame.phase === "second") return `B = ${setText(frame.second ?? 0)}`;
    if (!operation) return `A = ${setText(frame.first)}`;
    if (operation.kind === "add") return `add ${operation.member}: A | (1 << ${operation.member})`;
    if (operation.kind === "remove")
        return `remove ${operation.member}: A & ~(1 << ${operation.member})`;
    if (operation.kind === "has")
        return `has ${operation.member}? ${frame.isMember ? "yes" : "no"}`;
    return `A ${operation.kind === "and" ? "&" : "|"} B = ${setText(frame.result ?? 0)}`;
}

function SetRow({
    mask,
    y,
    label,
    focus,
    tone,
}: {
    mask: number;
    y: number;
    label: string;
    focus: number | null;
    tone: BlockTone;
}) {
    return (
        <>
            <FloorText at={[-1.2, y + 0.5, 0]} text={label} size={14} />
            {Array.from({ length: BITS }, (_, bit) => {
                const isMember = (mask & (1 << bit)) !== 0;
                return (
                    <Block
                        key={`${label}-${bit}`}
                        x={(BITS - 1 - bit) * GAP}
                        y={y}
                        w={1}
                        d={1}
                        h={isMember ? 0.9 : 0.2}
                        label={isMember ? 1 : 0}
                        labelSize={15}
                        tone={bit === focus ? "hot" : isMember ? tone : "faded"}
                    />
                );
            })}
        </>
    );
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const focus = frame.operation && "member" in frame.operation ? frame.operation.member : null;
    const rows = frame.result !== null ? 3 : frame.second !== null ? 2 : 1;
    return (
        <Stage label="Sets stored as bits" caption="bit k is 1 when k is in the set">
            {Array.from({ length: BITS }, (_, bit) => (
                <FloorText
                    key={`index-${bit}`}
                    at={[(BITS - 1 - bit) * GAP + 0.5, -0.8, 0]}
                    text={String(bit)}
                    size={13}
                    isAccent={bit === focus}
                />
            ))}
            <SetRow mask={frame.first} y={0} label="A" focus={focus} tone="plain" />
            {frame.second !== null ? (
                <SetRow mask={frame.second} y={ROW_GAP} label="B" focus={null} tone="tint" />
            ) : null}
            {frame.result !== null ? (
                <SetRow
                    mask={frame.result}
                    y={ROW_GAP * 2}
                    label={frame.operation?.kind === "and" ? "A & B" : "A | B"}
                    focus={null}
                    tone="good"
                />
            ) : null}
            <Tag
                at={[(BITS - 1) * GAP + 1, (rows - 1) * ROW_GAP + 0.5, 0.9]}
                text={describe(frame)}
                offset={[70, -70]}
                isAccent
            />
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="The sets"
                badge={`${membersOf(frame.first).length} in A`}
                isHighlighted={panel === "sets"}
            >
                <StatRow label="A" hint={binary(frame.first)} value={setText(frame.first)} />
                <StatRow
                    label="B"
                    hint={frame.second === null ? "not yet" : binary(frame.second)}
                    value={frame.second === null ? "–" : setText(frame.second)}
                />
                <StatRow
                    label={frame.operation?.kind === "or" ? "A | B" : "A & B"}
                    hint={frame.result === null ? "not yet" : binary(frame.result)}
                    value={frame.result === null ? "–" : setText(frame.result)}
                    isActive={frame.result !== null}
                />
            </SidePanel>
            <SidePanel title="Set operations as bit operations" isHighlighted={panel === "cost"}>
                {[
                    ["Add k", "A | (1 << k)"],
                    ["Remove k", "A & ~(1 << k)"],
                    ["Has k?", "A & (1 << k)"],
                    ["Both sets", "A & B"],
                    ["Either set", "A | B"],
                ].map(([name, code]) => (
                    <StatRow key={name} label={name} value={code} />
                ))}
            </SidePanel>
        </>
    );
}

function linesFor(frame: Frame): number[] {
    if (frame.phase === "start") return [1];
    if (frame.phase === "second") return [5];
    const kind = frame.operation?.kind ?? "add";
    return [{ add: 2, remove: 3, has: 4, and: 6, or: 7 }[kind]];
}

const DEFAULT_INPUT: Input = {
    first: [1, 3, 5],
    second: [0, 3, 6, 7],
    operations: [
        { kind: "add", member: 6 },
        { kind: "remove", member: 1 },
        { kind: "has", member: 3 },
        { kind: "and" },
        { kind: "or" },
    ],
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "bitsets");

export const bitsets: Lesson<Input, Frame> = {
    id: "bitsets",
    pseudocode: [
        "A = 0b00101010             # {1, 3, 5}",
        "A = A | (1 << 6)           # add 6",
        "A = A & ~(1 << 1)          # remove 1",
        "has3 = A & (1 << 3) != 0   # look up 3",
        "B = 0b11001001             # {0, 3, 6, 7}",
        "both = A & B               # intersection",
        "either = A | B             # union",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A set in a single number",
            short: "Idea",
            kind: "concept",
            frame: 0,
            panel: "sets",
            body: (
                <p>
                    To store a set of small numbers, use one bit per possible member: bit k is 1 if
                    k is in the set. The set {"{1, 3, 5}"} becomes 00101010, the single number{" "}
                    <strong>42</strong>.
                </p>
            ),
        },
        {
            title: "Add, remove, look up",
            short: "Edit",
            kind: "step",
            frame: at(frame => frame.operation?.kind === "has"),
            body: (
                <p>
                    Adding 6 sets bit 6 with OR. Removing 1 clears bit 1 with AND NOT. Asking "is 3
                    in?" tests bit 3 with AND. Each is one instruction, whatever the set's size. A
                    is now {"{3, 5, 6}"}.
                </p>
            ),
        },
        {
            title: "A second set",
            short: "Set B",
            kind: "step",
            badge: "Setup",
            frame: at(frame => frame.phase === "second"),
            body: (
                <p>
                    B = {"{0, 3, 6, 7}"} gets its own byte, lined up underneath so that each column
                    is the same member in both sets.
                </p>
            ),
        },
        {
            title: "Intersection is AND",
            short: "A & B",
            kind: "step",
            badge: "Combine",
            frame: at(frame => frame.operation?.kind === "and"),
            panel: "sets",
            body: (
                <p>
                    A member is in both sets when its bit is 1 in both rows. That is exactly AND,
                    done on all eight columns at once: A & B = <strong>{"{3, 6}"}</strong>.
                </p>
            ),
        },
        {
            title: "Union is OR",
            short: "A | B",
            kind: "step",
            badge: "Combine",
            frame: at(frame => frame.operation?.kind === "or"),
            body: (
                <p>
                    A member is in either set when its bit is 1 in at least one row: OR. A | B ={" "}
                    <strong>{"{0, 3, 5, 6, 7}"}</strong>, again in a single step.
                </p>
            ),
        },
        {
            title: "When the members are small numbers",
            short: "Cost",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "cost",
            body: (
                <p>
                    Bitsets shine when members are small whole numbers, such as days of the week,
                    chess squares or graph nodes. Members up to 63 fit in one 64-bit number.
                </p>
            ),
            note: {
                label: "COST",
                text: "Add, remove and look up are O(1). Union and intersection of sets over n possible members take n / 64 word operations.",
                tone: "scale",
            },
        },
    ],
    activeLines: linesFor,
    Scene,
    Side,
};
