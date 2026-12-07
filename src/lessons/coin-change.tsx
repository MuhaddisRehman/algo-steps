import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { slotX } from "../components/iso/layout";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { countLabel } from "../lib/count-label";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { BlockRow } from "../components/iso/block-row";
import { SidePanel } from "../components/side-panel";
import { FloorText } from "../components/iso/floor-text";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { coins: number[]; amount: number };

type Phase = "start" | "base" | "fill" | "done";

/** One way to finish the amount: the last coin, and the total it leads to (null if too big). */
type Try = { coin: number; total: number | null };

type Frame = {
    fewest: (number | null)[];
    /** Coin that gave each amount its best count. */
    lastCoin: (number | null)[];
    phase: Phase;
    current: number | null;
    tries: Try[];
};

const GAP = 1.2;
const COIN_Y = -3;

function makeFrames({ coins, amount }: Input): Frame[] {
    const fewest: (number | null)[] = Array.from({ length: amount + 1 }, () => null);
    const lastCoin: (number | null)[] = Array.from({ length: amount + 1 }, () => null);
    const frames: Frame[] = [];
    const push = (phase: Phase, current: number | null = null, tries: Try[] = []) =>
        frames.push({ fewest: [...fewest], lastCoin: [...lastCoin], phase, current, tries });

    push("start");
    fewest[0] = 0;
    push("base", 0);
    for (let total = 1; total <= amount; total += 1) {
        const tries: Try[] = coins.map(coin => ({
            coin,
            total: coin <= total ? (fewest[total - coin] as number) + 1 : null,
        }));
        for (const option of tries) {
            if (option.total === null) continue;
            if (fewest[total] === null || option.total <= (fewest[total] as number)) {
                fewest[total] = option.total;
                lastCoin[total] = option.coin;
            }
        }
        push("fill", total, tries);
    }
    push("done", amount);
    return frames;
}

/** Coins used for `total`, read back through lastCoin. */
function coinsFor(frame: Frame, total: number): number[] {
    const used: number[] = [];
    let left = total;
    while (left > 0 && frame.lastCoin[left] !== null) {
        used.push(frame.lastCoin[left] as number);
        left -= frame.lastCoin[left] as number;
    }
    return used;
}

function greedy(coins: number[], total: number): number[] {
    const used: number[] = [];
    let left = total;
    for (const coin of [...coins].sort((a, b) => b - a))
        while (coin <= left) {
            used.push(coin);
            left -= coin;
        }
    return used;
}

const heightOf = (count: number) => 0.4 + count * 0.45;

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { current } = frame;
    const best = current !== null ? frame.lastCoin[current] : null;
    const isFilling = frame.phase === "fill";
    const cells: RowCell[] = frame.fewest.map((count, total) => {
        if (count === null) return { label: "?", tone: "ghost", h: 0.3 };
        let tone: RowCell["tone"] = "plain";
        const isRead =
            isFilling &&
            current !== null &&
            frame.tries.some(option => option.coin <= current && current - option.coin === total);
        if (isRead)
            tone = best !== null && current !== null && total === current - best ? "dark" : "tint";
        if (total === current) tone = frame.phase === "done" ? "good" : "hot";
        return { label: count, tone, h: heightOf(count) };
    });
    let text: string | null = null;
    if (frame.phase === "base") text = "0 needs no coins";
    if (isFilling && current !== null)
        text = `${current} = ${best} + ${current - (best ?? 0)}: ${countLabel(frame.fewest[current] ?? 0, "coin")}`;
    if (frame.phase === "done" && current !== null)
        text = `${current} = ${coinsFor(frame, current).join(" + ")}`;
    const focus = current ?? 0;

    return (
        <Stage label="Fewest coins for every amount" caption={`coins: ${input.coins.join(", ")}`}>
            <BlockRow cells={cells} gap={GAP} />
            <FloorText at={[-1.3, 0.7, 0]} text="fewest" size={14} />
            {input.coins.map((coin, index) => (
                <Block
                    key={`coin-${coin}`}
                    x={slotX(index + 2, GAP)}
                    y={COIN_Y}
                    w={0.9}
                    d={0.9}
                    h={0.35}
                    label={coin}
                    labelSize={15}
                    tone={isFilling && coin === best ? "hot" : "tint"}
                />
            ))}
            <FloorText at={[slotX(1, GAP), COIN_Y + 0.45, 0]} text="coins" size={13} />
            {text ? (
                <Tag
                    at={[
                        slotX(focus, GAP) + 0.5,
                        0.5,
                        SHELF.height + heightOf(frame.fewest[focus] ?? 0),
                    ]}
                    text={text}
                    offset={[0, -70]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const greedySix = greedy(input.coins, 6);
    return (
        <>
            <SidePanel
                title="Making change"
                badge={frame.current === null ? "amounts 0 to 7" : `amount ${frame.current}`}
                isHighlighted={panel === "change"}
            >
                <CellRow
                    cells={frame.fewest.map((count, total) => {
                        let state: CellState | null = count === null ? "dead" : null;
                        if (total === frame.current) state = "hot";
                        return { label: `${total}: ${count ?? "?"}`, state };
                    })}
                />
                {frame.tries.map(option => (
                    <StatRow
                        key={option.coin}
                        label={`last coin ${option.coin}`}
                        hint={
                            option.total === null
                                ? "too big"
                                : `fewest[${(frame.current ?? 0) - option.coin}] + 1`
                        }
                        value={option.total ?? "–"}
                        isActive={option.coin === frame.lastCoin[frame.current ?? 0]}
                    />
                ))}
            </SidePanel>
            <SidePanel title="Greedy or table?" isHighlighted={panel === "greedy"}>
                <StatRow
                    label="Greedy for 6"
                    hint={greedySix.join(" + ")}
                    value={`${greedySix.length} coins`}
                />
                <StatRow
                    label="Table for 6"
                    hint={
                        frame.fewest[6] === null ? "not filled yet" : coinsFor(frame, 6).join(" + ")
                    }
                    value={frame.fewest[6] === null ? "?" : `${frame.fewest[6]} coins`}
                    isActive={frame.fewest[6] !== null}
                />
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    base: [1],
    fill: [2, 3, 4, 5, 6],
    done: [7],
};

const DEFAULT_INPUT: Input = { coins: [1, 3, 4], amount: 7 };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "coin-change");
const filled = (total: number) => at(frame => frame.phase === "fill" && frame.current === total);

export const coinChange: Lesson<Input, Frame> = {
    id: "coin-change",
    pseudocode: [
        "fewest[0] = 0; every other amount starts at ∞",
        "for amount in 1 .. target:",
        "    for coin in coins:",
        "        if coin <= amount:",
        "            try fewest[amount - coin] + 1",
        "    fewest[amount] = the smallest try",
        "return fewest[target]",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "When greedy goes wrong",
            short: "The task",
            kind: "problem",
            frame: 0,
            panel: "greedy",
            body: (
                <p>
                    Coins come in 1, 3 and 4. To make 6, grabbing the biggest coin first gives 4 + 1
                    + 1: three coins. But 3 + 3 needs only two. The greedy choice can be wrong, so
                    we need something that checks every option.
                </p>
            ),
        },
        {
            title: "Build up from below",
            short: "Small",
            kind: "step",
            badge: "Fill",
            frame: filled(2),
            body: (
                <p>
                    Answer every amount from 0 upwards. 0 needs no coins. 1 needs one coin, and 2
                    needs two 1s, because 3 and 4 are too big.
                </p>
            ),
        },
        {
            title: "Try every last coin",
            short: "Amount 3",
            kind: "step",
            badge: "Decision",
            frame: filled(3),
            panel: "change",
            body: (
                <p>
                    Whatever the best way to make 3 is, it ends with some coin. If it ends with 1,
                    the rest is the best for 2, plus one: 3 coins. If it ends with 3, the rest is
                    the best for 0, plus one: <strong>1 coin</strong>. Take the smallest.
                </p>
            ),
        },
        {
            title: "Each cell reads back",
            short: "Amount 5",
            kind: "step",
            badge: "Fill",
            frame: filled(5),
            body: (
                <p>
                    For 5, look back by each coin: to 4, to 2 and to 1. Those answers are already in
                    the table. The best ends with a 4 on top of 1: <strong>2 coins</strong>.
                </p>
            ),
        },
        {
            title: "The case greedy missed",
            short: "Amount 6",
            kind: "step",
            badge: "Fill",
            frame: filled(6),
            panel: "greedy",
            body: (
                <p>
                    For 6, ending with 4 leaves 2, which costs two more coins. Ending with 3 leaves
                    3, which costs just one. The table finds <strong>3 + 3</strong> because it tried
                    every last coin, not only the biggest.
                </p>
            ),
        },
        {
            title: "Any amount",
            short: "Result",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "change",
            body: (
                <p>
                    The row now answers every amount up to 7, and following the chosen coins back
                    lists them: 7 = 4 + 3.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(amount × coins) time and O(amount) space.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
