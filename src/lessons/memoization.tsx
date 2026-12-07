import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";
import type { GraphEdge, GraphNode } from "../components/iso/node-graph";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { treeLayout } from "../components/iso/layout";
import { SidePanel } from "../components/side-panel";
import { NodeGraph } from "../components/iso/node-graph";

type Input = { n: number };

type Mode = "plain" | "memo";

type Phase = "call" | "return" | "hit" | "done";

/** A call in the recursion tree. Ids are paths from the root: "r", "rL", "rLR", … */
type Call = { id: string; n: number; value: number | null; isHit: boolean };

type Frame = {
    mode: Mode;
    calls: Call[];
    current: string | null;
    phase: Phase;
    memo: (number | null)[];
    /** The call that just returned was a base case. */
    isBase: boolean;
};

const SIZE = 1.1;

function makeFrames({ n }: Input): Frame[] {
    const frames: Frame[] = [];
    let mode: Mode = "plain";
    let calls: Call[] = [];
    let memo: (number | null)[] = [];
    const push = (phase: Phase, current: string | null, isBase = false) =>
        frames.push({
            mode,
            calls: calls.map(call => ({ ...call })),
            current,
            phase,
            memo: [...memo],
            isBase,
        });
    const fib = (id: string, k: number): number => {
        const call: Call = { id, n: k, value: null, isHit: false };
        calls.push(call);
        if (mode === "memo" && memo[k] !== null && k >= 2) {
            call.isHit = true;
            call.value = memo[k];
            push("hit", id);
            return memo[k] as number;
        }
        push("call", id);
        const value = k < 2 ? k : fib(`${id}L`, k - 1) + fib(`${id}R`, k - 2);
        call.value = value;
        if (mode === "memo") memo[k] = value;
        push("return", id, k < 2);
        return value;
    };

    memo = Array.from({ length: n + 1 }, () => null);
    fib("r", n);
    push("done", null);

    mode = "memo";
    calls = [];
    memo = Array.from({ length: n + 1 }, () => null);
    fib("r", n);
    push("done", null);
    return frames;
}

function Scene({ frame, frames }: SimulationProps<Input, Frame>) {
    // lay out the whole tree of this mode up front, so blocks do not shift as calls appear
    const finished = frames.filter(item => item.mode === frame.mode).pop() as Frame;
    const ids = finished.calls.map(call => call.id);
    const positions = treeLayout("r", id =>
        [`${id}L`, `${id}R`].filter(child => ids.includes(String(child)))
    );
    const firstOfEach = new Map<number, string>();
    frame.calls.forEach(call => firstOfEach.has(call.n) || firstOfEach.set(call.n, call.id));

    const nodes: GraphNode[] = frame.calls.map(call => {
        let tone: BlockTone = call.value === null ? "tint" : "good";
        const isRepeat =
            frame.mode === "plain" && call.n >= 2 && firstOfEach.get(call.n) !== call.id;
        if (isRepeat && frame.phase === "done") tone = "dark";
        if (call.isHit) tone = "tint";
        if (call.id === frame.current) tone = "hot";
        return {
            id: call.id,
            at: positions.get(call.id) ?? [0, 0],
            label: call.isHit ? `${call.n}✓` : call.n,
            tone,
            z: call.id === frame.current ? 0.3 : 0,
        };
    });
    const edges: GraphEdge[] = frame.calls
        .filter(call => call.id !== "r")
        .map(call => ({
            from: call.id.slice(0, -1),
            to: call.id,
            isActive: frame.current !== null && frame.current.startsWith(call.id),
        }));
    const current = frame.calls.find(call => call.id === frame.current);
    let text: string | null = null;
    if (current && frame.phase === "call") text = `fib(${current.n})?`;
    if (current && frame.phase === "return") text = `fib(${current.n}) = ${current.value}`;
    if (current && frame.phase === "hit") text = `fib(${current.n}) is in the memo`;
    const [x, y] = positions.get(frame.current ?? "r") ?? [0, 0];

    return (
        <Stage
            label={frame.mode === "plain" ? "Plain recursion for fib" : "Recursion with a memo"}
            caption={frame.mode === "plain" ? "plain recursion" : "with a memo"}
        >
            <NodeGraph nodes={nodes} edges={edges} size={SIZE} />
            {text ? (
                <Tag at={[x + SIZE, y + SIZE / 2, 0.9]} text={text} offset={[60, -50]} isAccent />
            ) : null}
        </Stage>
    );
}

function plainCalls(n: number): number {
    return n < 2 ? 1 : 1 + plainCalls(n - 1) + plainCalls(n - 2);
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    return (
        <>
            <SidePanel
                title="What is remembered"
                badge={frame.mode === "plain" ? "no memo" : "memo"}
                isHighlighted={panel === "memo"}
            >
                <CellRow
                    label="memo"
                    cells={frame.memo.map((value, index) => ({
                        label: `${index}: ${frame.mode === "plain" || value === null ? "–" : value}`,
                        state:
                            value === null || frame.mode === "plain"
                                ? "dead"
                                : frame.calls.find(call => call.id === frame.current)?.n === index
                                  ? "hot"
                                  : "good",
                    }))}
                />
                <StatRow
                    label="Calls so far"
                    value={frame.calls.length}
                    tickOn={frame.calls.length}
                />
            </SidePanel>
            <SidePanel title="Calls needed" isHighlighted={panel === "cost"}>
                {[4, 10, 25].map(n => (
                    <StatRow
                        key={n}
                        label={`fib(${n})`}
                        hint={`plain ${plainCalls(n).toLocaleString()}`}
                        value={`memo ${2 * n - 1}`}
                    />
                ))}
            </SidePanel>
        </>
    );
}

function linesFor(frame: Frame): number[] {
    if (frame.phase === "call") return [1];
    if (frame.phase === "hit") return [3];
    if (frame.phase === "done") return [5];
    if (frame.isBase) return [2];
    return frame.mode === "memo" ? [4, 5] : [4];
}

const DEFAULT_INPUT: Input = { n: 4 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "memoization");

export const memoization: Lesson<Input, Frame> = {
    id: "memoization",
    pseudocode: [
        "fib(n):",
        "    if n < 2: return n",
        "    if n in memo: return memo[n]    # look it up",
        "    memo[n] = fib(n - 1) + fib(n - 2)",
        "    return memo[n]",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A recursion that branches",
            short: "Branches",
            kind: "problem",
            frame: at(frame => frame.mode === "plain" && frame.calls.length === 3),
            body: (
                <p>
                    fib(n) is fib(n − 1) + fib(n − 2), with fib(0) = 0 and fib(1) = 1. Written as
                    plain recursion, every call that is not a base case makes <strong>two</strong>{" "}
                    more calls.
                </p>
            ),
        },
        {
            title: "The same work, twice",
            short: "Repeats",
            kind: "problem",
            frame: at(frame => frame.mode === "plain" && frame.phase === "done"),
            body: (
                <p>
                    The whole tree for fib(4) has nine calls. fib(2) is worked out twice from
                    scratch, in the dark blocks, and fib(1) three times. Nothing tells the second
                    call that the first already knew the answer.
                </p>
            ),
            note: {
                label: "COST",
                text: "The tree roughly doubles with each step up in n: about 1.6ⁿ calls.",
                tone: "scale",
            },
        },
        {
            title: "Write the answers down",
            short: "Store",
            kind: "step",
            badge: "Fix",
            frame: at(
                frame =>
                    frame.mode === "memo" &&
                    frame.phase === "return" &&
                    frame.calls.find(call => call.id === frame.current)?.n === 2
            ),
            panel: "memo",
            body: (
                <p>
                    Keep a table, the <strong>memo</strong>. Each time a call finishes, store its
                    answer under its n. fib(2) = 1 is now written down.
                </p>
            ),
        },
        {
            title: "Look it up instead",
            short: "Look up",
            kind: "step",
            badge: "Fix",
            frame: at(frame => frame.phase === "hit"),
            body: (
                <p>
                    Before doing any work, check the memo. When fib(4) asks for fib(2), the answer
                    is already there, so the call returns at once and its whole subtree is never
                    built.
                </p>
            ),
        },
        {
            title: "Each question once",
            short: "Once",
            kind: "result",
            frame: at(frame => frame.mode === "memo" && frame.phase === "done"),
            panel: "cost",
            body: (
                <p>
                    Every value from fib(0) to fib(4) is computed once. The tree shrinks to a single
                    path down the left plus one look-up per level.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(n) calls and O(n) memory, instead of an exponential number of calls.",
                tone: "scale",
            },
        },
        {
            title: "When it works",
            short: "Recognise",
            kind: "idea",
            badge: "Recognise",
            frame: TOUR.length - 1,
            body: (
                <p>
                    Memoization helps when the same smaller questions come up again and again,
                    called <strong>overlapping subproblems</strong>, and when an answer depends only
                    on the question, not on what happened before.
                </p>
            ),
            note: {
                label: "RULE OF THUMB",
                text: "If a recursion tree repeats the same calls, add a memo keyed by the arguments.",
                tone: "idea",
            },
        },
    ],
    activeLines: linesFor,
    Scene,
    Side,
};
