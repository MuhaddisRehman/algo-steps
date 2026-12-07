import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { Shelf } from "../components/iso/shelf";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { items: string[] };

type Phase = "start" | "choose" | "record" | "undo" | "done";

type Frame = {
    chosen: string[];
    found: string[];
    phase: Phase;
    /** The item just chosen or put back. */
    moved: string | null;
    moves: number;
};

const GAP = 1.5;
const POOL_Y = -3;
const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th"];

function makeFrames({ items }: Input): Frame[] {
    const chosen: string[] = [];
    const found: string[] = [];
    const frames: Frame[] = [];
    let moves = 0;
    const push = (phase: Phase, moved: string | null = null) =>
        frames.push({ chosen: [...chosen], found: [...found], phase, moved, moves });

    const explore = () => {
        if (chosen.length === items.length) {
            found.push(chosen.join(""));
            push("record");
            return;
        }
        for (const item of items) {
            if (chosen.includes(item)) continue;
            chosen.push(item);
            moves += 1;
            push("choose", item);
            explore();
            chosen.pop();
            moves += 1;
            push("undo", item);
        }
    };

    push("start");
    explore();
    push("done");
    return frames;
}

function tagText(frame: Frame): string | null {
    if (frame.phase === "choose") return `choose ${frame.moved}`;
    if (frame.phase === "undo") return `un-choose ${frame.moved}`;
    if (frame.phase === "record") return `${frame.chosen.join("")} ✓`;
    return null;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const slots = input.items.length;
    const text = tagText(frame);
    const focusSlot =
        frame.phase === "undo" ? frame.chosen.length : Math.max(frame.chosen.length - 1, 0);

    return (
        <Stage label="Fill the slots one choice at a time" caption="choose, explore, un-choose">
            <Shelf count={slots} gap={GAP} range={null} showIndexes={false} />
            {Array.from({ length: slots }, (_, slot) => (
                <FloorText
                    key={`ordinal-${slot}`}
                    at={[slot * GAP + 0.5, SHELF.front + 0.5, 0]}
                    text={ORDINALS[slot]}
                    isAccent={slot === focusSlot && frame.phase !== "start"}
                />
            ))}
            <FloorText at={[-1.3, POOL_Y + 0.5, 0]} text="left" size={13} />
            {input.items.map((item, home) => {
                const slot = frame.chosen.indexOf(item);
                const isChosen = slot >= 0;
                let tone: BlockTone = isChosen ? "tint" : "plain";
                if (frame.phase === "record" && isChosen) tone = "good";
                if (item === frame.moved) tone = "hot";
                return (
                    <Block
                        key={item}
                        x={isChosen ? slot * GAP : home * GAP}
                        y={isChosen ? 0 : POOL_Y}
                        z={isChosen ? SHELF.height : 0}
                        h={0.9}
                        label={item}
                        tone={tone}
                        enterDelay={home * 60}
                    />
                );
            })}
            {text ? (
                <Tag
                    at={[focusSlot * GAP + 0.5, 0.5, SHELF.height + 0.9]}
                    text={text}
                    offset={[50, -60]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    let total = 1;
    for (let factor = 2; factor <= input.items.length; factor += 1) total *= factor;
    return (
        <>
            <SidePanel
                title="Arrangements"
                badge={`${frame.found.length} / ${total}`}
                isHighlighted={panel === "found"}
            >
                <CellRow
                    cells={frame.found.map(order => ({
                        key: order,
                        label: order,
                        state:
                            frame.phase === "record" && order === frame.chosen.join("")
                                ? "hot"
                                : "good",
                    }))}
                    emptyLabel="none yet"
                />
                <StatRow label="Choices made and undone" value={frame.moves} tickOn={frame.moves} />
            </SidePanel>
            <SidePanel title="How fast it grows" isHighlighted={panel === "growth"}>
                {[3, 5, 8, 12].map(count => {
                    let orders = 1;
                    for (let factor = 2; factor <= count; factor += 1) orders *= factor;
                    return (
                        <StatRow
                            key={count}
                            label={`${count} items`}
                            value={orders.toLocaleString()}
                        />
                    );
                })}
                <p className="muted">n choices, then n − 1, then n − 2: n! in all.</p>
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    choose: [5, 6],
    record: [2, 3],
    undo: [7],
    done: [1],
};

const DEFAULT_INPUT: Input = { items: ["A", "B", "C"] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "permutations");

export const permutations: Lesson<Input, Frame> = {
    id: "permutations",
    pseudocode: [
        "arrange(chosen):",
        "    if every item is chosen:",
        "        record(chosen); return",
        "    for item in items not yet chosen:",
        "        chosen.push(item)        # choose",
        "        arrange(chosen)          # explore",
        "        chosen.pop()             # un-choose",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Every possible order",
            short: "The task",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Three letters, A, B and C, and three slots. List every order they can stand in.
                    We want a method that never misses one and never lists one twice.
                </p>
            ),
        },
        {
            title: "Choose, then choose again",
            short: "ABC",
            kind: "step",
            frame: at(frame => frame.phase === "record"),
            panel: "found",
            body: (
                <p>
                    Fill the slots left to right, always taking the first letter still free: A, then
                    B, then C. All slots are full, so <strong>ABC</strong> is recorded.
                </p>
            ),
        },
        {
            title: "Undo the last choices",
            short: "Undo",
            kind: "step",
            badge: "Backtrack",
            frame: at(frame => frame.phase === "undo" && frame.chosen.join("") === "A"),
            body: (
                <p>
                    To find another order, take back the latest choice. C goes back, but it was the
                    only option for the 3rd slot. So B goes back too: the 2nd slot still has an
                    untried option.
                </p>
            ),
        },
        {
            title: "Try the next option",
            short: "ACB",
            kind: "step",
            frame: at(frame => frame.phase === "record" && frame.found.length === 2),
            body: (
                <p>
                    Put C in the 2nd slot instead. Only B is left for the 3rd. That gives{" "}
                    <strong>ACB</strong>.
                </p>
            ),
        },
        {
            title: "Back all the way",
            short: "Undo A",
            kind: "step",
            badge: "Backtrack",
            frame: at(frame => frame.phase === "undo" && frame.chosen.length === 0),
            body: (
                <p>
                    Every order starting with A is done. Un-choose all the way back to the 1st slot.
                    The slots are empty again, but we remember that A has been tried there.
                </p>
            ),
        },
        {
            title: "A new first letter",
            short: "B first",
            kind: "step",
            frame: at(frame => frame.phase === "choose" && frame.chosen.join("") === "B"),
            body: (
                <p>
                    B takes the 1st slot, and the same pattern runs again for the two letters left.
                    Then C gets its turn at the front.
                </p>
            ),
        },
        {
            title: "Choose, explore, un-choose",
            short: "All six",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "growth",
            body: (
                <p>
                    Six orders, each found once. The whole search is three moves repeated:{" "}
                    <strong>choose</strong> an option, <strong>explore</strong> what follows, then{" "}
                    <strong>un-choose</strong> it so the next option starts from a clean state.
                </p>
            ),
            note: {
                label: "COST",
                text: "n items have n! orders, so the search is O(n × n!). Ten items already give 3.6 million.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
