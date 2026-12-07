import type { Lesson, SimulationProps } from "./types";
import type { ChainLink, ChainNode } from "../components/iso/node-chain";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeChain } from "../components/iso/node-chain";
import { FloorText } from "../components/iso/floor-text";
import { CHAIN } from "../components/iso/chain-geometry";

type Input = { values: number[]; loopTo: number | null };

type Phase = "start" | "round" | "middle" | "loop" | "meet";

type Frame = {
    phase: Phase;
    slow: number;
    fast: number;
    round: number;
    /** Index the last node points back to, or null for a list that ends. */
    loopTo: number | null;
};

function makeFrames({ values, loopTo }: Input): Frame[] {
    const last = values.length - 1;
    const next = (index: number): number | null => {
        if (index < last) return index + 1;
        return loopTo;
    };
    const frames: Frame[] = [];
    let slow = 0;
    let fast = 0;
    let round = 0;
    const add = (phase: Phase) => frames.push({ phase, slow, fast, round, loopTo });

    add(loopTo === null ? "start" : "loop");
    for (;;) {
        const fastOne = next(fast);
        const fastTwo = fastOne === null ? null : next(fastOne);
        if (fastTwo === null) {
            // fast ran off the end: slow is in the middle
            add("middle");
            return frames;
        }
        slow = next(slow) ?? slow;
        fast = fastTwo;
        round += 1;
        if (slow === fast) {
            add("meet");
            return frames;
        }
        add("round");
    }
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const last = input.values.length - 1;
    const hasLoop = frame.loopTo !== null;
    const place = (index: number): [number, number] => {
        // with a loop, the last node drops in front so the loop closes in a triangle
        if (hasLoop && index === last) return [(last - 1.5) * CHAIN.gap, 2.4];
        return [index * CHAIN.gap, 0];
    };
    const isDone = frame.phase === "middle" || frame.phase === "meet";
    const nodes: ChainNode[] = input.values.map((value, index) => {
        let tone: ChainNode["tone"] = "plain";
        if (index === frame.slow) tone = "tint";
        if (index === frame.fast) tone = "dark";
        if (isDone && index === frame.slow) tone = "good";
        const [x, y] = place(index);
        return { id: index, label: value, x, y, tone };
    });
    const links: ChainLink[] = input.values.map((_, index) => ({
        from: index,
        to: index < last ? index + 1 : frame.loopTo,
        isActive: hasLoop && index === last,
    }));
    const top = (index: number): [number, number, number] => {
        const [x, y] = place(index);
        return [x + CHAIN.width / 2, y + 0.5, CHAIN.height];
    };
    const isTogether = frame.slow === frame.fast;

    return (
        <Stage label="Two cursors moving at different speeds" caption="slow moves 1, fast moves 2">
            <NodeChain nodes={nodes} links={links} />
            <FloorText at={[-1.6, 2, 0]} text="LINKED LIST" size={13} />
            <Tag at={top(0)} text="head" offset={[-50, -60]} />
            {isTogether ? (
                <Tag
                    at={top(frame.slow)}
                    text={frame.phase === "meet" ? "slow = fast: loop!" : "slow, fast"}
                    offset={[30, -80]}
                    isAccent
                />
            ) : (
                <>
                    <Tag
                        at={top(frame.slow)}
                        text={frame.phase === "middle" ? "slow: middle" : "slow"}
                        offset={[-10, -80]}
                        isAccent
                    />
                    <Tag at={top(frame.fast)} text="fast" offset={[30, -60]} />
                </>
            )}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <SidePanel title="The two cursors" isHighlighted={panel === "cursors"}>
            <StatRow
                label="slow"
                hint="1 step a round"
                value={input.values[frame.slow]}
                tickOn={frame.slow}
                isActive
            />
            <StatRow
                label="fast"
                hint="2 steps a round"
                value={input.values[frame.fast]}
                tickOn={frame.fast}
            />
            <StatRow label="Rounds" value={frame.round} tickOn={frame.round} />
            <p className="muted">
                {frame.loopTo === null
                    ? "When fast reaches the end, slow has gone half as far."
                    : "In a loop, fast gains one node on slow every round."}
            </p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    loop: [1],
    round: [2, 3, 4],
    middle: [5],
    meet: [4],
};

const DEFAULT_INPUT: Input = { values: [3, 8, 12, 20, 27], loopTo: null };
const TOUR = [...makeFrames(DEFAULT_INPUT), ...makeFrames({ ...DEFAULT_INPUT, loopTo: 2 })];
const at = frameFinder(TOUR, "fast-slow");

export const fastSlow: Lesson<Input, Frame> = {
    id: "fast-slow",
    pseudocode: [
        "slow = head, fast = head",
        "while fast.next and fast.next.next:",
        "    slow = slow.next; fast = fast.next.next",
        "    if slow == fast: return 'loop'",
        "return slow    # the middle",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    tourFrames: TOUR,
    steps: [
        {
            title: "Two cursors, two speeds",
            short: "Idea",
            kind: "concept",
            frame: at(frame => frame.phase === "start"),
            panel: "cursors",
            body: (
                <p>
                    Put two cursors on the head. Each round, <code>slow</code> moves one node and{" "}
                    <code>fast</code> moves two. The gap between them tells us things a single pass
                    cannot.
                </p>
            ),
            note: {
                label: "ALSO KNOWN AS",
                text: "The tortoise and the hare, or Floyd's cycle detection.",
            },
        },
        {
            title: "One round",
            short: "Round",
            kind: "step",
            frame: at(frame => frame.phase === "round" && frame.loopTo === null),
            body: (
                <p>
                    After one round slow is on 8 and fast is on 12. Fast is always twice as far
                    along.
                </p>
            ),
        },
        {
            title: "The middle",
            short: "Middle",
            kind: "result",
            frame: at(frame => frame.phase === "middle"),
            body: (
                <p>
                    One more round puts fast on the last node, 27, so it can go no further. Slow has
                    gone half as far: it sits on <strong>12</strong>, the middle.
                </p>
            ),
            note: {
                label: "COST",
                text: "One pass and two pointers: O(n) time, O(1) memory.",
                tone: "scale",
            },
        },
        {
            title: "A list with a loop",
            short: "Loop",
            kind: "problem",
            frame: at(frame => frame.phase === "loop"),
            body: (
                <p>
                    Now 27 points back to 12 instead of null. Walking this list never ends. How do
                    we notice, without marking every node we visit?
                </p>
            ),
        },
        {
            title: "Send them round",
            short: "Round",
            kind: "step",
            frame: at(
                frame => frame.phase === "round" && frame.loopTo !== null && frame.round === 1
            ),
            body: (
                <p>
                    Run the same rounds. Fast reaches the loop first and starts going round it. Slow
                    follows later.
                </p>
            ),
        },
        {
            title: "Fast comes up behind",
            short: "Gaining",
            kind: "step",
            frame: at(
                frame => frame.phase === "round" && frame.loopTo !== null && frame.round === 2
            ),
            body: (
                <p>
                    Slow is on 12 and fast is on 27, one node behind it round the loop. Each round
                    fast gains exactly one node, so it cannot jump over slow.
                </p>
            ),
        },
        {
            title: "They meet",
            short: "Meet",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Next round both land on 20. If the cursors ever meet, the list has a loop. If
                    fast reaches null instead, it does not.
                </p>
            ),
            note: {
                label: "COST",
                text: "They meet within one lap: O(n) time, O(1) memory.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
