import type { Lesson, SimulationProps } from "./types";
import type { BlockTone } from "../components/iso/block";

import { Tag } from "../components/iso/tag";
import { frameFinder } from "./frame-finder";
import { Block } from "../components/iso/block";
import { Stage } from "../components/iso/stage";
import { Shelf } from "../components/iso/shelf";
import { countLabel } from "../lib/count-label";
import { StatRow } from "../components/stat-row";
import { SidePanel } from "../components/side-panel";
import { SHELF } from "../components/iso/shelf-geometry";

type Input = { values: number[]; target: number; certificate: number[] };

type Phase = "start" | "verify" | "try" | "found";

type Frame = { chosen: number[]; phase: Phase; tries: number; sum: number };

const GAP = 1.25;

function indexesOf(mask: number, count: number): number[] {
    return Array.from({ length: count }, (_, index) => index).filter(index => mask & (1 << index));
}

function makeFrames({ values, target, certificate }: Input): Frame[] {
    const total = (chosen: number[]) => chosen.reduce((sum, index) => sum + values[index], 0);
    const frames: Frame[] = [{ chosen: [], phase: "start", tries: 0, sum: 0 }];
    frames.push({ chosen: certificate, phase: "verify", tries: 0, sum: total(certificate) });
    // finding: try every subset in order until one adds up
    for (let mask = 1; mask < 2 ** values.length; mask += 1) {
        const chosen = indexesOf(mask, values.length);
        const sum = total(chosen);
        frames.push({ chosen, phase: sum === target ? "found" : "try", tries: mask, sum });
        if (sum === target) break;
    }
    return frames;
}

function Scene({ input, frame }: SimulationProps<Input, Frame>) {
    const { values, target } = input;
    const isGood = frame.phase === "verify" || frame.phase === "found";
    return (
        <Stage label={`Pick numbers that add to ${target}`} caption={`target = ${target}`}>
            <Shelf count={values.length} gap={GAP} />
            {values.map((value, index) => {
                const isChosen = frame.chosen.includes(index);
                let tone: BlockTone = "plain";
                if (isChosen) tone = isGood ? "good" : "tint";
                return (
                    <Block
                        key={index}
                        x={index * GAP}
                        y={isChosen ? -1 : 0}
                        z={SHELF.height + (isChosen ? 0.9 : 0)}
                        label={value}
                        tone={tone}
                        enterDelay={index * 45}
                    />
                );
            })}
            {frame.phase !== "start" ? (
                <Tag
                    at={[(values.length * GAP) / 2, -0.5, SHELF.height + 2]}
                    text={`${frame.chosen.map(index => values[index]).join(" + ")} = ${frame.sum}${frame.sum === target ? " ✓" : ""}`}
                    offset={[0, -70]}
                    isAccent={isGood}
                />
            ) : null}
        </Stage>
    );
}

function Side({ input, frame, panel }: SimulationProps<Input, Frame>) {
    const subsets = 2 ** input.values.length - 1;
    return (
        <>
            <SidePanel
                title={frame.phase === "verify" ? "Checking an answer" : "Searching for one"}
                badge={
                    frame.phase === "verify" ? "1 check" : countLabel(frame.tries, "try", "tries")
                }
                isHighlighted={panel === "work"}
            >
                <StatRow
                    label={frame.phase === "verify" ? "Additions to check" : "Subsets tried"}
                    value={frame.phase === "verify" ? frame.chosen.length - 1 : frame.tries}
                    tickOn={frame.tries}
                    isActive
                />
                <StatRow
                    label="Subsets in total"
                    hint={`2ⁿ − 1 for n = ${input.values.length}`}
                    value={subsets}
                />
            </SidePanel>
            <SidePanel title="Check vs search" isHighlighted={panel === "growth"}>
                {[6, 20, 40, 60].map(count => (
                    <StatRow
                        key={count}
                        label={`n = ${count}`}
                        hint={`check ≈ ${count} steps`}
                        value={(2 ** count).toExponential(1)}
                    />
                ))}
                <p className="muted">Right column: subsets a blind search may try.</p>
            </SidePanel>
        </>
    );
}

const PHASE_LINES: Record<Phase, number[]> = {
    start: [1],
    verify: [1, 2],
    try: [4, 5],
    found: [5, 6],
};

const DEFAULT_INPUT: Input = { values: [3, 34, 4, 12, 5, 2], target: 9, certificate: [2, 4] };
const TOUR = makeFrames(DEFAULT_INPUT);
const at = frameFinder(TOUR, "p-vs-np");

export const pVsNp: Lesson<Input, Frame> = {
    id: "p-vs-np",
    pseudocode: [
        "verify(chosen, target):",
        "    return sum(chosen) == target        # fast",
        "search(values, target):",
        "    for each subset of values:          # 2ⁿ of them",
        "        if sum(subset) == target:",
        "            return subset",
    ],
    input: DEFAULT_INPUT,
    makeFrames,
    steps: [
        {
            title: "Find numbers that add to 9",
            short: "Problem",
            kind: "problem",
            frame: 0,
            body: (
                <p>
                    Six numbers on a shelf. Can you pick some of them that add up to exactly{" "}
                    <strong>9</strong>? This is the subset-sum problem.
                </p>
            ),
        },
        {
            title: "Checking an answer is quick",
            short: "Check",
            kind: "concept",
            badge: "Check",
            frame: at(frame => frame.phase === "verify"),
            panel: "work",
            body: (
                <p>
                    If someone hands you an answer, 4 and 5, checking it takes one addition. The
                    work grows only a little as the list gets longer.
                </p>
            ),
        },
        {
            title: "Finding one is not",
            short: "Search",
            kind: "step",
            badge: "Search",
            frame: at(frame => frame.tries === 11),
            panel: "work",
            body: (
                <p>
                    Without a hint, the obvious method is to try subsets one by one and add each up.
                    Most miss: too small, or far too big because of 34. Nothing tells us which
                    subsets to skip.
                </p>
            ),
        },
        {
            title: "The count explodes",
            short: "Scale",
            kind: "cost",
            badge: "Scale",
            frame: TOUR.length - 1,
            panel: "growth",
            body: (
                <p>
                    The 20th subset is 4 + 5. Six numbers have 63 subsets to try, and every extra
                    number doubles that. With 60 numbers it is about 10¹⁸ tries, while checking one
                    answer stays tiny.
                </p>
            ),
        },
        {
            title: "P and NP",
            short: "P vs NP",
            kind: "concept",
            frame: TOUR.length - 1,
            body: (
                <p>
                    <strong>P</strong> holds problems we can solve quickly. <strong>NP</strong>{" "}
                    holds problems whose answers we can check quickly. Is every quickly checkable
                    problem also quickly solvable?
                </p>
            ),
            note: {
                label: "UNSOLVED",
                text: "Nobody has proved it either way. A proof would change cryptography, which relies on some problems staying hard.",
                tone: "warn",
            },
        },
        {
            title: "Knowing when to stop looking",
            short: "In practice",
            kind: "idea",
            badge: "In practice",
            frame: TOUR.length - 1,
            body: (
                <p>
                    When a problem is known to be this hard, stop hunting for a fast exact method.
                    Use a good-enough approximation, a heuristic, or a smarter search that works
                    well on the inputs you actually have.
                </p>
            ),
            note: {
                label: "GOOD TO KNOW",
                text: "Subset-sum, the travelling salesman and timetabling all belong to the same hard family.",
                tone: "idea",
            },
        },
    ],
    activeLines: frame => PHASE_LINES[frame.phase],
    Scene,
    Side,
};
