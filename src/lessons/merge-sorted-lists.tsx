import type { WorldPoint } from "../lib/iso";
import type { Lesson, SimulationProps } from "./types";
import type { ChainLink, ChainNode } from "../components/iso/node-chain";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { NodeChain } from "../components/iso/node-chain";
import { FloorText } from "../components/iso/floor-text";
import { CHAIN } from "../components/iso/chain-geometry";

type Input = { first: number[]; second: number[] };

type Phase = "start" | "compare" | "take" | "rest" | "done";

type Frame = {
    phase: Phase;
    first: number[];
    second: number[];
    merged: number[];
    /** Value just spliced onto the merged list. */
    taken: number | null;
    comparisons: number;
};

const ROW_Y = { first: 0, second: 2.4, merged: 4.8 };

function makeFrames(input: Input): Frame[] {
    const first = [...input.first];
    const second = [...input.second];
    const merged: number[] = [];
    const frames: Frame[] = [];
    let comparisons = 0;
    const add = (phase: Phase, taken: number | null = null) =>
        frames.push({
            phase,
            first: [...first],
            second: [...second],
            merged: [...merged],
            taken,
            comparisons,
        });

    add("start");
    while (first.length && second.length) {
        comparisons += 1;
        add("compare");
        // splice the smaller front node onto the tail of the merged list
        const source = first[0] <= second[0] ? first : second;
        const value = source.shift() ?? 0;
        merged.push(value);
        add("take", value);
    }
    // whatever is left is already sorted: link it on in one step
    merged.push(...first, ...second);
    first.length = 0;
    second.length = 0;
    add("rest");
    add("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const nodes: ChainNode[] = [];
    const links: ChainLink[] = [];
    const isCompare = frame.phase === "compare";
    const addRow = (
        values: number[],
        y: number,
        xFor: (value: number, index: number) => number,
        isMerged: boolean
    ) => {
        values.forEach((value, index) => {
            let tone: ChainNode["tone"] = isMerged ? "good" : "plain";
            if (isCompare && index === 0 && !isMerged) tone = "dark";
            if (value === frame.taken) tone = "hot";
            nodes.push({ id: value, label: value, x: xFor(value, index), y, tone });
            const next = values[index + 1];
            const isLastMerged = isMerged && next === undefined;
            if (!isLastMerged || frame.phase === "done")
                links.push({
                    from: value,
                    to: next ?? null,
                    isActive: isMerged && next === frame.taken,
                });
        });
    };
    const originalX = (list: number[]) => (value: number) => list.indexOf(value) * CHAIN.gap + 1.2;
    addRow(frame.first, ROW_Y.first, originalX(input.first), false);
    addRow(frame.second, ROW_Y.second, originalX(input.second), false);
    addRow(frame.merged, ROW_Y.merged, (_, index) => index * CHAIN.gap, true);
    const firstFront = frame.first[0];
    const secondFront = frame.second[0];
    const tail = frame.merged[frame.merged.length - 1];
    const frontOfFirst: WorldPoint = [
        originalX(input.first)(firstFront ?? 0) + CHAIN.width,
        ROW_Y.first + 0.5,
        CHAIN.height,
    ];

    return (
        <Stage label="Merging two sorted linked lists" caption="always take the smaller front node">
            <NodeChain nodes={nodes} links={links} />
            <FloorText at={[-1, ROW_Y.first + 0.5, 0]} text="list A" size={13} />
            <FloorText at={[-1, ROW_Y.second + 0.5, 0]} text="list B" size={13} />
            <FloorText at={[-2.2, ROW_Y.merged + 0.5, 0]} text="merged" size={13} />
            {isCompare && firstFront !== undefined && secondFront !== undefined ? (
                <Tag
                    at={frontOfFirst}
                    text={`${firstFront} vs ${secondFront}`}
                    offset={[60, -50]}
                    isAccent
                />
            ) : null}
            {tail !== undefined ? (
                <Tag
                    at={[
                        (frame.merged.length - 1) * CHAIN.gap + CHAIN.width / 2,
                        ROW_Y.merged + 0.5,
                        CHAIN.height,
                    ]}
                    text="tail"
                    offset={[30, 60]}
                />
            ) : null}
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const isCompare = frame.phase === "compare";
    return (
        <SidePanel title="The merge" isHighlighted={panel === "merge"}>
            <p className="muted">List A</p>
            <CellRow
                cells={frame.first.map((value, index) => ({
                    key: value,
                    label: value,
                    state: isCompare && index === 0 ? "hot" : null,
                }))}
                emptyLabel="empty"
            />
            <p className="muted">List B</p>
            <CellRow
                cells={frame.second.map((value, index) => ({
                    key: value,
                    label: value,
                    state: isCompare && index === 0 ? "hot" : null,
                }))}
                emptyLabel="empty"
            />
            <p className="muted">Merged</p>
            <CellRow
                cells={frame.merged.map(value => ({ key: value, label: value, state: "good" }))}
                emptyLabel="empty"
            />
            <StatRow
                label="Comparisons"
                value={frame.comparisons}
                tickOn={frame.comparisons}
                isActive
            />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    compare: [2, 3],
    take: [4, 5, 6],
    rest: [7],
    done: [8],
};

const DEFAULT_INPUT: Input = { first: [1, 4, 6], second: [2, 3, 5] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "merge-sorted-lists");

export const mergeSortedLists: Lesson<Input, Frame> = {
    id: "merge-sorted-lists",
    pseudocode: [
        "dummy = Node(); tail = dummy",
        "while a and b:",
        "    smaller = a if a.value <= b.value else b",
        "    tail.next = smaller",
        "    move smaller's list on by one",
        "    tail = tail.next",
        "tail.next = a or b",
        "return dummy.next",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Two lists into one",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    Two linked lists, each already sorted: 1, 4, 6 and 2, 3, 5. Join them into one
                    sorted list by relinking the nodes we have, without making new ones.
                </p>
            ),
        },
        {
            title: "Compare the fronts",
            short: "Compare",
            kind: "step",
            frame: at(frame => frame.phase === "compare" && frame.merged.length === 0),
            panel: "merge",
            body: (
                <p>
                    The smallest value left must be at the front of one of the lists. Compare just
                    the two fronts: 1 and 2.
                </p>
            ),
        },
        {
            title: "Splice the smaller one in",
            short: "Splice",
            kind: "step",
            frame: at(frame => frame.phase === "take" && frame.taken === 1),
            body: (
                <p>
                    1 is smaller. Link it onto the <code>tail</code> of the merged list and move
                    list A on to its next node, 4.
                </p>
            ),
        },
        {
            title: "Again",
            short: "Again",
            kind: "step",
            frame: at(frame => frame.phase === "take" && frame.taken === 2),
            body: <p>Now 4 meets 2. 2 is smaller, so it is spliced on and list B moves on to 3.</p>,
        },
        {
            title: "Whichever is smaller",
            short: "Repeat",
            kind: "step",
            frame: at(frame => frame.phase === "take" && frame.taken === 3),
            body: (
                <p>
                    It does not matter which list a node came from. 4 against 3: 3 wins. Each
                    comparison places exactly one node.
                </p>
            ),
        },
        {
            title: "One list",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            body: (
                <p>
                    After 4 and 5, list B is empty. The rest of list A, just 6, is linked on in one
                    go. The result is 1, 2, 3, 4, 5, 6.
                </p>
            ),
            note: {
                label: "COST",
                text: "Each node is placed once: O(n + m) time and O(1) extra memory.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
