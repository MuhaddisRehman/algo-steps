import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";

type Operation = "push_back" | "push_front" | "pop_front" | "pop_back";

type Input = { start: number[]; operations: [Operation, number?][]; word: string };

type Phase = "start" | Operation | "load" | "compare" | "done";

/** `slot` is a position along the line: the back has the smallest slot, the front the largest. */
type Item = { id: string; label: string; slot: number };

type Frame = {
    /** Back first, front last. */
    items: Item[];
    /** Items taken off by this frame's operation, drawn just beyond the end they left. */
    removed: Item[];
    phase: Phase;
    isMatch: boolean;
};

const GAP = 1.25;

function makeFrames({ start, operations, word }: Input): Frame[] {
    let items: Item[] = start.map((value, slot) => ({ id: `n${value}`, label: `${value}`, slot }));
    const frames: Frame[] = [];
    const add = (phase: Phase, removed: Item[] = [], isMatch = false) =>
        frames.push({ items: [...items], removed, phase, isMatch });

    add("start");
    for (const [operation, value] of operations) {
        const back = items[0];
        const front = items[items.length - 1];
        if (operation === "push_back" && value !== undefined) {
            items = [{ id: `n${value}`, label: `${value}`, slot: back.slot - 1 }, ...items];
            add(operation);
        } else if (operation === "push_front" && value !== undefined) {
            items = [...items, { id: `n${value}`, label: `${value}`, slot: front.slot + 1 }];
            add(operation);
        } else if (operation === "pop_front") {
            items = items.slice(0, -1);
            add(operation, [{ ...front, slot: front.slot + 1 }]);
        } else if (operation === "pop_back") {
            items = items.slice(1);
            add(operation, [{ ...back, slot: back.slot - 1 }]);
        }
    }

    // a palindrome check: compare and remove both ends until at most one letter is left
    items = [...word].map((letter, slot) => ({ id: `w${slot}`, label: letter, slot }));
    add("load");
    let isPalindrome = true;
    while (items.length > 1) {
        const back = items[0];
        const front = items[items.length - 1];
        items = items.slice(1, -1);
        const isMatch = back.label === front.label;
        add(
            "compare",
            [
                { ...back, slot: back.slot - 1 },
                { ...front, slot: front.slot + 1 },
            ],
            isMatch
        );
        if (!isMatch) {
            isPalindrome = false;
            break;
        }
    }
    add("done", [], isPalindrome);
    return frames;
}

function operationText(frame: Frame): string {
    const back = frame.items[0]?.label;
    const front = frame.items[frame.items.length - 1]?.label;
    switch (frame.phase) {
        case "push_back":
            return `push_back(${back})`;
        case "push_front":
            return `push_front(${front})`;
        case "pop_front":
        case "pop_back":
            return `${frame.phase}() → ${frame.removed[0].label}`;
        case "load":
            return "load the word, one letter per item";
        case "compare":
            return `${frame.removed[0].label} vs ${frame.removed[1].label}: ${frame.isMatch ? "match" : "differ"}`;
        case "done":
            return frame.isMatch ? "one or none left: palindrome" : "not a palindrome";
        default:
            return "add or remove at either end";
    }
}

function Scene({ frame }: SimulationProps<Input, Frame>) {
    const back = frame.items[0];
    const front = frame.items[frame.items.length - 1];
    const middle = frame.items.length > 0 ? (back.slot + front.slot) / 2 : 0;
    const isNew = (item: Item) =>
        (frame.phase === "push_back" && item === back) ||
        (frame.phase === "push_front" && item === front);

    return (
        <Stage label="A double-ended queue" caption="back ← items → front">
            {frame.items.map(item => {
                let tone: BlockTone = "plain";
                if (item === back || item === front) tone = "tint";
                if (isNew(item)) tone = "hot";
                if (frame.phase === "done" && frame.items.length === 1) tone = "good";
                return (
                    <Block
                        key={item.id}
                        x={item.slot * GAP}
                        y={0}
                        h={0.9}
                        label={item.label}
                        tone={tone}
                    />
                );
            })}
            {frame.removed.map(item => (
                <Block
                    key={item.id}
                    x={item.slot * GAP}
                    y={0}
                    z={0.6}
                    h={0.9}
                    label={item.label}
                    tone={frame.phase === "compare" && !frame.isMatch ? "hot" : "good"}
                />
            ))}
            {frame.items.length > 0 ? (
                <>
                    <Tag at={[back.slot * GAP + 0.5, 1, 0]} text="back" offset={[-30, 50]} />
                    <Tag at={[front.slot * GAP + 0.5, 1, 0]} text="front" offset={[30, 50]} />
                </>
            ) : null}
            <Tag
                at={[middle * GAP + 0.5, 0.5, 0.9]}
                text={operationText(frame)}
                offset={[0, -100]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const isOperation = (name: Operation) =>
        frame.phase === name ||
        (frame.phase === "compare" && (name === "pop_front" || name === "pop_back"));
    return (
        <>
            <SidePanel
                title="At a glance"
                badge={`size ${frame.items.length}`}
                isHighlighted={panel === "deque"}
            >
                <CellRow
                    label="Back to front"
                    cells={frame.items.map((item, position) => ({
                        label: item.label,
                        state:
                            position === 0 || position === frame.items.length - 1 ? "hot" : "live",
                    }))}
                    emptyLabel="empty"
                />
                <p className="muted" style={{ marginTop: 8 }}>
                    Back → front. Both ends are open.
                </p>
            </SidePanel>
            <SidePanel title="Operations" isHighlighted={panel === "cost"}>
                {(["push_front", "push_back", "pop_front", "pop_back"] as const).map(name => (
                    <StatRow key={name} label={name} value="O(1)" isActive={isOperation(name)} />
                ))}
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1, 2, 3, 4],
    push_front: [1],
    push_back: [2],
    pop_front: [3],
    pop_back: [4],
    load: [5, 6],
    compare: [7, 8],
    done: [9],
};

const DEFAULT_INPUT: Input = {
    start: [20, 30, 40],
    operations: [["push_back", 10], ["push_front", 50], ["pop_front"], ["pop_back"]],
    word: "LEVEL",
};
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "deques");

export const deques: Lesson<Input, Frame> = {
    id: "deques",
    pseudocode: [
        "push_front(x): add x beyond the front",
        "push_back(x):  add x beyond the back",
        "pop_front():   remove and return the front",
        "pop_back():    remove and return the back",
        "is_palindrome(word):",
        "    letters = deque(word)",
        "    while size(letters) > 1:",
        "        if pop_front() != pop_back(): return false",
        "    return true",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Open at both ends",
            short: "Deque",
            kind: "concept",
            frame: 0,
            body: (
                <p>
                    A <strong>deque</strong> (double-ended queue, said "deck") lets you add and
                    remove at the front <em>and</em> at the back. It can act as a stack or as a
                    queue.
                </p>
            ),
            note: {
                label: "PICTURE IT",
                text: "A train you can couple or uncouple carriages at either end.",
                tone: "idea",
            },
        },
        {
            title: "push_back",
            short: "push_back",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "push_back"),
            panel: "deque",
            body: (
                <p>
                    <code>push_back(10)</code> adds 10 beyond the back. The other items stay where
                    they are.
                </p>
            ),
        },
        {
            title: "push_front",
            short: "push_front",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "push_front"),
            body: (
                <p>
                    <code>push_front(50)</code> adds 50 beyond the front. A queue could not do this:
                    50 skipped the line.
                </p>
            ),
        },
        {
            title: "pop_front",
            short: "pop_front",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "pop_front"),
            body: (
                <p>
                    <code>pop_front()</code> removes and returns the front item, 50. Now 40 is the
                    front.
                </p>
            ),
        },
        {
            title: "pop_back",
            short: "pop_back",
            kind: "step",
            badge: "Operation",
            frame: at(frame => frame.phase === "pop_back"),
            panel: "cost",
            body: (
                <p>
                    <code>pop_back()</code> removes and returns the back item, 10. We are back to
                    20, 30, 40.
                </p>
            ),
            note: {
                label: "COST",
                text: "All four are O(1), built on a circular buffer or a doubly linked list.",
                tone: "scale",
            },
        },
        {
            title: "Using both ends",
            short: "Example",
            kind: "step",
            badge: "Example",
            frame: at(frame => frame.phase === "load"),
            body: (
                <p>
                    Does <strong>LEVEL</strong> read the same both ways? Put its letters in a deque.
                    The first letter sits at the back and the last at the front.
                </p>
            ),
        },
        {
            title: "Compare the ends",
            short: "Compare",
            kind: "step",
            badge: "Example",
            frame: at(frame => frame.phase === "compare"),
            body: (
                <p>
                    Pop one letter from each end and compare them. L and L match, so carry on with
                    what is left: E, V, E.
                </p>
            ),
        },
        {
            title: "Until one is left",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    E and E match too, and only V remains. A middle letter has nothing to match, so
                    LEVEL is a palindrome. Any mismatch would have stopped the loop with false.
                </p>
            ),
            note: {
                label: "WHERE YOU MEET THEM",
                text: "Undo histories with a size limit, work-stealing schedulers, and the sliding window maximum.",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
