import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { CellRow } from "../components/cell-row";
import { StatRow } from "../components/stat-row";
import { slotX } from "../components/iso/layout";
import { SidePanel } from "../components/side-panel";
import { MatchRows, PATTERN_ROW_Y } from "../components/iso/match-rows";

type Input = { text: string; pattern: string };

type Phase = "start" | "match" | "mismatch" | "explain" | "slide" | "found" | "done";

type Frame = {
    phase: Phase;
    /** Text index and pattern index being compared. */
    textIndex: number;
    patternIndex: number;
    comparisons: number;
    /** Letters kept matched after a fall-back, shown while explaining it. */
    kept: number | null;
};

const GAP = 1.2;

/** fallback[j] = length of the longest proper prefix of pattern[0..j] that is also its suffix. */
function fallbackTable(pattern: string): number[] {
    const table = Array.from(pattern, () => 0);
    let length = 0;
    for (let index = 1; index < pattern.length; index += 1) {
        while (length > 0 && pattern[index] !== pattern[length]) length = table[length - 1];
        if (pattern[index] === pattern[length]) length += 1;
        table[index] = length;
    }
    return table;
}

function makeFrames({ text, pattern }: Input): Frame[] {
    const table = fallbackTable(pattern);
    const frames: Frame[] = [];
    let comparisons = 0;
    let textIndex = 0;
    let patternIndex = 0;
    const add = (phase: Phase, kept: number | null = null) =>
        frames.push({ phase, textIndex, patternIndex, comparisons, kept });

    add("start");
    while (textIndex < text.length) {
        comparisons += 1;
        if (text[textIndex] === pattern[patternIndex]) {
            add("match");
            if (patternIndex === pattern.length - 1) {
                add("found");
                break;
            }
            textIndex += 1;
            patternIndex += 1;
        } else if (patternIndex > 0) {
            // keep the longest prefix that is also a suffix of what matched; the text never moves back
            add("mismatch");
            const kept = table[patternIndex - 1];
            add("explain", kept);
            patternIndex = kept;
            add("slide", kept);
        } else {
            add("mismatch");
            textIndex += 1;
        }
    }
    add("done");
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { text, pattern } = input;
    const shift = frame.textIndex - frame.patternIndex;
    const isFinished = frame.phase === "found" || frame.phase === "done";
    const kept = frame.kept ?? 0;
    const patternTones: BlockTone[] = Array.from(pattern, (_, index) => {
        if (isFinished) return "good";
        if (frame.phase === "start") return "plain";
        if (frame.phase === "explain") {
            if (index < kept) return "hot";
            return index < frame.patternIndex ? "tint" : "plain";
        }
        if (frame.phase === "slide") return index < kept ? "good" : "plain";
        if (index < frame.patternIndex) return "good";
        if (index === frame.patternIndex) return frame.phase === "mismatch" ? "hot" : "good";
        return "plain";
    });
    const textTones: BlockTone[] = Array.from(text, (_, index) => {
        if (frame.phase === "start") return "plain";
        if (frame.phase === "explain") {
            const matchedFrom = frame.textIndex - frame.patternIndex;
            if (index >= frame.textIndex - kept && index < frame.textIndex) return "hot";
            if (index >= matchedFrom && index < frame.textIndex) return "tint";
            return "plain";
        }
        const offset = index - shift;
        if (offset < 0 || offset >= pattern.length) return index < shift ? "faded" : "plain";
        if (offset <= frame.patternIndex) return patternTones[offset];
        return "plain";
    });
    const compareX = slotX(frame.textIndex, GAP) + 0.5;
    let message = "";
    if (frame.phase === "match")
        message = `${pattern[frame.patternIndex]} = ${pattern[frame.patternIndex]}`;
    if (frame.phase === "mismatch")
        message = `${text[frame.textIndex]} ≠ ${pattern[frame.patternIndex]}`;
    if (frame.phase === "explain") message = `“${pattern.slice(0, kept)}” still lines up`;
    if (frame.phase === "slide") message = `carry on at text ${frame.textIndex}`;
    if (isFinished) message = `found at ${shift}`;

    return (
        <Stage
            label="KMP search: the text pointer never moves back"
            caption={`pattern “${pattern}”`}
        >
            <MatchRows
                text={text}
                pattern={pattern}
                shift={frame.phase === "explain" ? frame.textIndex - frame.patternIndex : shift}
                textTones={textTones}
                patternTones={patternTones}
                lifted={
                    frame.phase === "match" || frame.phase === "mismatch"
                        ? frame.patternIndex
                        : null
                }
                gap={GAP}
            />
            {message ? (
                <Tag
                    at={[compareX, PATTERN_ROW_Y + 1, 0.7]}
                    text={message}
                    offset={[70, 50]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const table = fallbackTable(input.pattern);
    const lookedUp =
        frame.phase === "explain" || frame.phase === "slide" ? frame.patternIndex - 1 : null;
    return (
        <>
            <SidePanel title="The search" isHighlighted={panel === "search"}>
                <StatRow
                    label="Text position"
                    hint="only moves forward"
                    value={frame.textIndex}
                    tickOn={frame.textIndex}
                />
                <StatRow
                    label="Letter comparisons"
                    value={frame.comparisons}
                    tickOn={frame.comparisons}
                    isActive
                />
            </SidePanel>
            <SidePanel title="Fall-back table" isHighlighted={panel === "table"}>
                <CellRow
                    cells={Array.from(input.pattern, letter => ({ label: letter }))}
                    label="pattern"
                />
                <CellRow
                    label="fall back to"
                    cells={table.map((value, index) => ({
                        label: value,
                        state: frame.phase === "explain" && index === lookedUp ? "hot" : null,
                    }))}
                />
                <p className="muted">
                    After matching j + 1 letters, a miss falls back to table[j] letters.
                </p>
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1, 2],
    match: [4, 5],
    mismatch: [4],
    explain: [6],
    slide: [6],
    found: [5],
    done: [5],
};

const DEFAULT_INPUT: Input = { text: "ABABAC", pattern: "ABAC" };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "kmp");

export const kmp: Lesson<Input, Frame> = {
    id: "kmp",
    pseudocode: [
        "kmp(text, pattern):",
        "    table = fallback table of pattern",
        "    j = 0",
        "    for each letter c of text:",
        "        if c == pattern[j]: j = j + 1; if j == m: found",
        "        elif j > 0: j = table[j - 1]; compare c again",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Never look twice",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    The same search, <strong>ABAC</strong> in <strong>ABABAC</strong>, but now the
                    rule is: never step back in the text. Each text letter should be read only a few
                    times at most.
                </p>
            ),
        },
        {
            title: "Three match, then a miss",
            short: "Miss",
            kind: "step",
            frame: at(frame => frame.phase === "mismatch" && frame.patternIndex > 0),
            panel: "search",
            body: (
                <p>
                    A, B, A match, then B meets C. Simple search would slide one place and re-read
                    the B and A it has already seen.
                </p>
            ),
        },
        {
            title: "What the matches already say",
            short: "Idea",
            kind: "idea",
            frame: at(frame => frame.phase === "explain"),
            panel: "table",
            body: (
                <p>
                    We know the last three text letters are <strong>ABA</strong>. Its ending “A” is
                    also how the pattern starts. So the pattern's first letter is already matched
                    against the text, with no need to look again.
                </p>
            ),
        },
        {
            title: "Slide so they line up",
            short: "Slide",
            kind: "step",
            frame: at(frame => frame.phase === "slide"),
            body: (
                <p>
                    Slide the pattern so its leading A sits under that text A. The table says how
                    far: after 3 matched letters, keep 1. The text position stays at 3.
                </p>
            ),
        },
        {
            title: "Carry on from where the text stopped",
            short: "Found",
            kind: "step",
            badge: "Found",
            frame: at(frame => frame.phase === "found"),
            body: (
                <p>
                    Compare text letter 3 with pattern letter 1: B = B. Then A = A and C = C. Found
                    at position <strong>2</strong>, and the text pointer only ever moved forward.
                </p>
            ),
        },
        {
            title: "The table that makes it work",
            short: "Table",
            kind: "result",
            frame: TOUR.length - 1,
            panel: "table",
            body: (
                <p>
                    The fall-back table is built once from the pattern alone. For each length it
                    stores how much of the pattern still lines up after a miss.
                </p>
            ),
            note: {
                label: "COST",
                text: "O(m) to build the table and O(n) to search: O(n + m) in total.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
