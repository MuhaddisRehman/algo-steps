import type { Lesson, SimulationProps } from "./types";
import type { CellState } from "../components/cell-row";
import type { BlockTone } from "../components/iso/block";
import type { RowCell } from "../components/iso/block-row";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { wordHash } from "../lib/word-hash";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { slotX } from "../components/iso/layout";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { BlockRow } from "../components/iso/block-row";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { size: number; added: string[]; questions: string[] };

type Phase = "start" | "add" | "no" | "maybe";

type Frame = {
    bits: number[];
    phase: Phase;
    word: string | null;
    /** Bit positions chosen by h1 and h2 for the word. */
    positions: number[];
    /** Positions that were already 1 before this add. */
    shared: number[];
    added: string[];
};

const GAP = 1.2;

function hashTwo(word: string, size: number): number {
    let sum = 0;
    [...word].forEach((letter, index) => {
        sum += letter.charCodeAt(0) * (index + 1);
    });
    return sum % size;
}

function makeFrames({ size, added, questions }: Input): Frame[] {
    const bits = Array.from({ length: size }, () => 0);
    const stored: string[] = [];
    const frames: Frame[] = [];
    const add = (phase: Phase, word: string | null, positions: number[], shared: number[] = []) =>
        frames.push({ bits: [...bits], phase, word, positions, shared, added: [...stored] });

    add("start", null, []);
    for (const word of added) {
        const positions = [wordHash(word, size), hashTwo(word, size)];
        const shared = positions.filter(position => bits[position] === 1);
        for (const position of positions) bits[position] = 1;
        stored.push(word);
        add("add", word, positions, shared);
    }
    for (const word of questions) {
        const positions = [wordHash(word, size), hashTwo(word, size)];
        const isMaybe = positions.every(position => bits[position] === 1);
        add(isMaybe ? "maybe" : "no", word, positions);
    }
    return frames;
}

function verdict(frame: Frame): string {
    if (frame.phase === "add")
        return `add ${frame.word}: set bits ${frame.positions.join(" and ")}`;
    if (frame.phase === "no") return `${frame.word}? a 0 bit: definitely not`;
    if (frame.phase === "maybe") return `${frame.word}? all 1s: maybe`;
    return "8 bits, all 0";
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const isQuestion = frame.phase === "no" || frame.phase === "maybe";
    const cells: RowCell[] = frame.bits.map((bit, position) => {
        let tone: BlockTone = bit === 1 ? "tint" : "plain";
        if (frame.positions.includes(position)) {
            if (frame.phase === "add") tone = frame.shared.includes(position) ? "dark" : "hot";
            if (isQuestion) tone = bit === 1 ? "good" : "hot";
        }
        return { label: bit, tone, isLifted: frame.positions.includes(position) };
    });
    const middle = frame.positions.length
        ? (frame.positions[0] + frame.positions[frame.positions.length - 1]) / 2
        : (input.size - 1) / 2;
    return (
        <Stage label="A Bloom filter" caption={`${input.size} bits, 2 hash functions`}>
            <BlockRow cells={cells} gap={GAP} />
            {frame.word !== null ? (
                <Block
                    key={`word-${frame.word}`}
                    x={slotX(middle, GAP) - 0.25}
                    y={-3.4}
                    w={1.5}
                    h={0.7}
                    label={isQuestion ? `${frame.word}?` : frame.word}
                    labelSize={15}
                    tone={isQuestion ? "dark" : "hot"}
                />
            ) : null}
            {frame.positions.map((position, index) => (
                <Tag
                    key={`hash-${index}`}
                    at={[slotX(position, GAP) + 0.5, SHELF.front, 0]}
                    text={`h${index + 1}`}
                    offset={[index === 0 ? -24 : 24, 50]}
                />
            ))}
            <Tag
                at={[slotX(middle, GAP) + 0.5, -3, 0.7]}
                text={verdict(frame)}
                offset={[0, -70]}
                isAccent={frame.phase !== "start"}
            />
        </Stage>
    );
}

function Side({ frame, panel }: SimulationProps<Input, Frame>) {
    const ones = frame.bits.filter(bit => bit === 1).length;
    return (
        <SidePanel
            title="The filter"
            badge={`${ones} of ${frame.bits.length} set`}
            isHighlighted={panel === "filter"}
        >
            <CellRow
                label="Bits"
                cells={frame.bits.map((bit, position) => {
                    let state: CellState | null = bit === 1 ? "live" : null;
                    if (frame.positions.includes(position)) state = "hot";
                    return { label: bit, state };
                })}
            />
            <StatRow label="Words added" value={frame.added.join(", ") || "none"} />
            <StatRow
                label="Answer"
                value={frame.phase === "no" ? "no" : frame.phase === "maybe" ? "maybe" : "–"}
                isActive={frame.phase === "no" || frame.phase === "maybe"}
            />
            <p className="muted" style={{ marginTop: 8 }}>
                The words themselves are never stored, only the bits.
            </p>
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    add: [2, 3, 4],
    no: [5, 6, 7],
    maybe: [5, 6, 8],
};

const DEFAULT_INPUT: Input = { size: 8, added: ["cat", "cow"], questions: ["dog", "ape"] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "bloom-filters");

export const bloomFilters: Lesson<Input, Frame> = {
    id: "bloom-filters",
    pseudocode: [
        "bits = [0] * m",
        "add(word):",
        "    for each hash function h:",
        "        bits[h(word) mod m] = 1",
        "might_contain(word):",
        "    for each hash function h:",
        "        if bits[h(word) mod m] == 0: return no",
        "    return maybe",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "A set that forgets the keys",
            short: "The idea",
            kind: "concept",
            frame: 0,
            body: (
                <p>
                    A <strong>Bloom filter</strong> answers “have I seen this?” using only a row of
                    bits. It never stores the words, so it is tiny, but it can be wrong in one
                    direction.
                </p>
            ),
        },
        {
            title: "Adding sets a few bits",
            short: "Add cat",
            kind: "step",
            badge: "Add",
            frame: at(frame => frame.phase === "add" && frame.word === "cat"),
            panel: "filter",
            body: (
                <p>
                    Two hash functions turn cat into two positions, 0 and 1. Adding cat just sets
                    those two bits to 1.
                </p>
            ),
        },
        {
            title: "Bits are shared",
            short: "Add cow",
            kind: "step",
            badge: "Add",
            frame: at(frame => frame.phase === "add" && frame.word === "cow"),
            body: (
                <p>
                    cow maps to 1 and 6. Bit 1 is already set by cat, so only bit 6 changes. Words
                    overlap in the bits, which is why a bit can never be cleared again.
                </p>
            ),
        },
        {
            title: "A zero means no",
            short: "dog?",
            kind: "step",
            badge: "Query",
            frame: at(frame => frame.phase === "no"),
            body: (
                <p>
                    Is dog in? Its bits are 2 and 7, and bit 2 is still 0. Had dog been added, that
                    bit would be 1, so the answer is a sure <strong>no</strong>.
                </p>
            ),
        },
        {
            title: "All ones means maybe",
            short: "ape?",
            kind: "step",
            badge: "Query",
            frame: at(frame => frame.phase === "maybe"),
            body: (
                <p>
                    ape maps to 6 and 0, and both are 1, set by cow and cat. ape was never added.
                    The filter can only say <strong>maybe</strong>: this is a false positive.
                </p>
            ),
        },
        {
            title: "A cheap first check",
            short: "Trade-off",
            kind: "result",
            badge: "Trade-off",
            frame: TOUR.length - 1,
            body: (
                <p>
                    No false negatives, a few false positives, and very little memory. More bits and
                    a good number of hashes keep the false positive rate low. Use it to skip slow
                    lookups that would find nothing.
                </p>
            ),
            note: {
                label: "WHERE YOU MEET THEM",
                text: "Databases check them before reading from disk; browsers once used one for unsafe web addresses.",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
