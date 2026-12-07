import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Stage } from "../components/iso/stage";
import { StatRow } from "../components/stat-row";
import { slotX } from "../components/iso/layout";
import { SidePanel } from "../components/side-panel";
import { MatchRows, PATTERN_ROW_Y } from "../components/iso/match-rows";

type Input = { text: string; pattern: string };

type Phase = "start" | "match" | "mismatch" | "found" | "done";

type Frame = {
    phase: Phase;
    shift: number;
    /** Pattern index being compared, or -1 before the first comparison. */
    index: number;
    comparisons: number;
};

const GAP = 1.2;

function makeFrames({ text, pattern }: Input): Frame[] {
    const frames: Frame[] = [];
    let comparisons = 0;
    const add = (phase: Phase, shift: number, index: number) =>
        frames.push({ phase, shift, index, comparisons });

    add("start", 0, -1);
    for (let shift = 0; shift + pattern.length <= text.length; shift += 1) {
        let index = 0;
        for (; index < pattern.length; index += 1) {
            comparisons += 1;
            if (text[shift + index] !== pattern[index]) {
                add("mismatch", shift, index);
                break;
            }
            add("match", shift, index);
        }
        if (index === pattern.length) {
            add("found", shift, pattern.length - 1);
            break;
        }
    }
    add("done", frames[frames.length - 1].shift, pattern.length - 1);
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { text, pattern } = input;
    const isFinished = frame.phase === "found" || frame.phase === "done";
    const patternTones: BlockTone[] = [...pattern].map((_, index) => {
        if (isFinished) return "good";
        if (index < frame.index) return "good";
        if (index === frame.index) return frame.phase === "mismatch" ? "hot" : "good";
        return "plain";
    });
    const textTones: BlockTone[] = [...text].map((_, index) => {
        const offset = index - frame.shift;
        if (frame.phase === "start" || offset < 0 || offset >= pattern.length) return "plain";
        return offset <= frame.index ? patternTones[offset] : "tint";
    });
    const compareX = slotX(frame.shift + Math.max(frame.index, 0), GAP) + 0.5;
    let message = "";
    if (frame.phase === "match") message = `${pattern[frame.index]} = ${pattern[frame.index]}`;
    if (frame.phase === "mismatch")
        message = `${text[frame.shift + frame.index]} ≠ ${pattern[frame.index]}`;
    if (isFinished) message = `found at ${frame.shift}`;

    return (
        <Stage label="Searching for a pattern inside a text" caption={`pattern “${pattern}”`}>
            <MatchRows
                text={text}
                pattern={pattern}
                shift={frame.shift}
                textTones={textTones}
                patternTones={patternTones}
                lifted={frame.phase === "match" || frame.phase === "mismatch" ? frame.index : null}
                gap={GAP}
            />
            {message ? (
                <Tag
                    at={[compareX, PATTERN_ROW_Y + 1, 0.7]}
                    text={message}
                    offset={[60, 50]}
                    isAccent
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const worst = (input.text.length - input.pattern.length + 1) * input.pattern.length;
    return (
        <SidePanel title="The search" isHighlighted={panel === "search"}>
            <StatRow label="Pattern starts at" value={frame.shift} tickOn={frame.shift} />
            <StatRow
                label="Letter comparisons"
                value={frame.comparisons}
                tickOn={frame.comparisons}
                isActive
            />
            <StatRow label="Worst case" hint="every start × every letter" value={worst} />
        </SidePanel>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    match: [3, 4],
    mismatch: [4, 5],
    found: [6],
    done: [6],
};

const DEFAULT_INPUT: Input = { text: "ABABAC", pattern: "ABAC" };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "pattern-matching");

export const patternMatching: Lesson<Input, Frame> = {
    id: "pattern-matching",
    pseudocode: [
        "find(text, pattern):",
        "    for start from 0 to n - m:",
        "        for j from 0 to m - 1:",
        "            compare text[start + j] with pattern[j]",
        "            if they differ: try the next start",
        "        if every letter matched: return start",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Find one string in another",
            short: "The task",
            kind: "problem",
            frame: at(frame => frame.phase === "start"),
            body: (
                <p>
                    Where does <strong>ABAC</strong> appear inside <strong>ABABAC</strong>? This is
                    what the find box in an editor does.
                </p>
            ),
        },
        {
            title: "Letter by letter",
            short: "Compare",
            kind: "step",
            badge: "Compare",
            frame: at(frame => frame.phase === "match" && frame.shift === 0 && frame.index === 2),
            panel: "search",
            body: (
                <p>
                    Line the pattern up under the start of the text and compare one letter at a
                    time. A, B and A all agree.
                </p>
            ),
        },
        {
            title: "A mismatch",
            short: "Mismatch",
            kind: "step",
            badge: "Compare",
            frame: at(frame => frame.phase === "mismatch" && frame.shift === 0),
            body: (
                <p>
                    The fourth letter differs: the text has B where the pattern wants C. This start
                    fails.
                </p>
            ),
        },
        {
            title: "Slide along and start again",
            short: "Shift",
            kind: "step",
            badge: "Shift",
            frame: at(frame => frame.phase === "mismatch" && frame.shift === 1),
            body: (
                <p>
                    Move the pattern one place right and compare from its first letter again. B is
                    not A, so this start fails at once.
                </p>
            ),
        },
        {
            title: "A match",
            short: "Found",
            kind: "result",
            frame: at(frame => frame.phase === "found"),
            body: (
                <p>
                    One more slide. Starting at 2, all four letters agree: the pattern is found at
                    position <strong>2</strong>.
                </p>
            ),
        },
        {
            title: "Do not look twice",
            short: "Faster",
            kind: "cost",
            badge: "Faster",
            frame: TOUR.length - 1,
            panel: "search",
            body: (
                <p>
                    After the first miss we went back and compared text letters we had already read.
                    On bad inputs that adds up to about n × m comparisons. KMP, next, avoids it.
                </p>
            ),
            note: {
                label: "COST",
                text: "Simple search is O(n × m) in the worst case.",
                tone: "scale",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
