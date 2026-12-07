import type { WorldPoint } from "../lib/iso";
import type { Lesson, SimulationProps } from "./types";
import type { ChainLink, ChainNode } from "../components/iso/node-chain";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { CellRow } from "../components/cell-row";
import { SidePanel } from "../components/side-panel";
import { NodeChain } from "../components/iso/node-chain";
import { FloorText } from "../components/iso/floor-text";
import { CHAIN } from "../components/iso/chain-geometry";

type Input = { values: number[] };

type Phase = "start" | "setup" | "rewrite" | "advance" | "done";

type Frame = {
    phase: Phase;
    /** Where each node's next pointer leads (a node index), or null. */
    pointsTo: (number | null)[];
    previous: number | null;
    current: number | null;
    following: number | null;
    head: number | null;
    rewrites: number;
};

function makeFrames({ values }: Input): Frame[] {
    const pointsTo: (number | null)[] = values.map((_, index) =>
        index < values.length - 1 ? index + 1 : null
    );
    const frames: Frame[] = [];
    let previous: number | null = null;
    let current: number | null = values.length ? 0 : null;
    let following: number | null = null;
    let head: number | null = current;
    let rewrites = 0;
    const add = (phase: Phase) =>
        frames.push({
            phase,
            pointsTo: [...pointsTo],
            previous,
            current,
            following,
            head,
            rewrites,
        });

    add("start");
    add("setup");
    while (current !== null) {
        // save the rest of the list before the pointer is turned round
        following = pointsTo[current];
        pointsTo[current] = previous;
        rewrites += 1;
        add("rewrite");
        previous = current;
        current = following;
        add("advance");
    }
    head = previous;
    following = null;
    add("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const count = input.values.length;
    const nodes: ChainNode[] = input.values.map((value, index) => {
        let tone: ChainNode["tone"] = "plain";
        if (frame.current !== null && index < frame.current) tone = "tint";
        if (frame.current === null && frame.phase !== "start") tone = "good";
        if (index === frame.current) tone = "hot";
        if (frame.phase === "start") tone = "plain";
        return { id: index, label: value, x: index * CHAIN.gap, tone };
    });
    const justTurned = frame.phase === "rewrite" ? frame.current : null;
    const links: ChainLink[] = frame.pointsTo.map((target, index) => ({
        from: index,
        to: target,
        isActive: index === justTurned,
        // a turned pointer to null sticks out to the left
        nullSide: frame.rewrites > index ? "left" : "right",
    }));
    const top = (index: number | null): WorldPoint =>
        index === null
            ? [count * CHAIN.gap + 0.4, 0.5, 0]
            : [index * CHAIN.gap + CHAIN.width / 2, 0.5, CHAIN.height];
    const nullLeft: WorldPoint = [-1.4, 0.5, 0];
    const showsCursors = frame.phase !== "start" && frame.phase !== "done";

    return (
        <Stage label="Reversing a linked list in place" caption="turn one pointer at a time">
            <NodeChain nodes={nodes} links={links} />
            <FloorText at={[-1.6, 2, 0]} text="LINKED LIST" size={13} />
            {frame.head !== null ? (
                <Tag
                    at={top(frame.head)}
                    text="head"
                    offset={[0, -110]}
                    isAccent={frame.phase === "done"}
                />
            ) : null}
            {showsCursors ? (
                <>
                    <Tag
                        at={frame.previous === null ? nullLeft : top(frame.previous)}
                        text="prev"
                        offset={[-40, -60]}
                    />
                    <Tag at={top(frame.current)} text="cur" offset={[0, 60]} isAccent />
                    {frame.phase === "rewrite" ? (
                        <Tag at={top(frame.following)} text="next" offset={[40, -60]} />
                    ) : null}
                </>
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const firstUndone = frame.current ?? input.values.length;
    const reversed = input.values.slice(0, frame.phase === "start" ? 0 : firstUndone).reverse();
    const remaining = frame.phase === "start" ? input.values : input.values.slice(firstUndone);
    return (
        <SidePanel
            title="Two halves"
            badge={countLabel(frame.rewrites, "rewrite")}
            isHighlighted={panel === "halves"}
        >
            <p className="muted">Reversed, starting at prev</p>
            <CellRow
                cells={reversed.map(value => ({ label: value, state: "good" }))}
                emptyLabel="empty"
                endLabel="null"
            />
            <p className="muted">Still to do, starting at cur</p>
            <CellRow
                cells={remaining.map(value => ({ label: value }))}
                emptyLabel="empty"
                endLabel="null"
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [],
    setup: [1],
    rewrite: [3, 4],
    advance: [5],
    done: [6],
};

const DEFAULT_INPUT: Input = { values: [12, 20, 27, 33] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "reversing-a-list");

export const reversingAList: Lesson<Input, Frame> = {
    id: "reversing-a-list",
    pseudocode: [
        "prev = null, cur = head",
        "while cur is not null:",
        "    next = cur.next",
        "    cur.next = prev",
        "    prev = cur; cur = next",
        "head = prev",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Turn every pointer round",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    Reverse the list so it reads 33, 27, 20, 12. We do not copy anything: we only
                    turn each arrow to point the other way.
                </p>
            ),
        },
        {
            title: "Three cursors",
            short: "Setup",
            kind: "step",
            badge: "Setup",
            frame: at(frame => frame.phase === "setup"),
            panel: "halves",
            body: (
                <p>
                    <code>prev</code> starts at null and <code>cur</code> at the head. A third,{" "}
                    <code>next</code>, will hold on to the rest of the list each time.
                </p>
            ),
            note: {
                label: "WATCH OUT",
                text: "Turn cur.next before saving it and the rest of the list is lost for good.",
                tone: "warn",
            },
        },
        {
            title: "Turn the pointer",
            short: "Rewrite",
            kind: "step",
            badge: "Rewrite",
            frame: at(frame => frame.phase === "rewrite" && frame.current === 0),
            body: (
                <p>
                    Save <code>next</code> = 20, then point 12 back at <code>prev</code>, which is
                    null. 12 will be the last node of the reversed list.
                </p>
            ),
        },
        {
            title: "Step along",
            short: "Advance",
            kind: "step",
            badge: "Advance",
            frame: at(frame => frame.phase === "advance" && frame.previous === 0),
            body: (
                <p>
                    <code>prev</code> moves to 12 and <code>cur</code> to 20, the node we saved.
                    Everything left of cur is now reversed.
                </p>
            ),
        },
        {
            title: "Again",
            short: "Again",
            kind: "step",
            badge: "Rewrite",
            frame: at(frame => frame.phase === "rewrite" && frame.current === 1),
            body: <p>Save 27, point 20 back at 12, then step along.</p>,
        },
        {
            title: "And again",
            short: "And again",
            kind: "step",
            badge: "Rewrite",
            frame: at(frame => frame.phase === "rewrite" && frame.current === 2),
            body: (
                <p>Save 33, point 27 back at 20, then step along. Same three moves every time.</p>
            ),
        },
        {
            title: "Off the end",
            short: "Last",
            kind: "step",
            badge: "Rewrite",
            frame: at(frame => frame.phase === "advance" && frame.current === null),
            body: (
                <p>
                    33 is pointed back at 27. The saved <code>next</code> was null, so{" "}
                    <code>cur</code> falls off the end and the loop stops.
                </p>
            ),
        },
        {
            title: "A new head",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    <code>prev</code> is on 33, the old tail. Make it the head: the list now reads
                    33, 27, 20, 12.
                </p>
            ),
            note: {
                label: "COST",
                text: "One visit per node and three pointers: O(n) time, O(1) extra memory.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
