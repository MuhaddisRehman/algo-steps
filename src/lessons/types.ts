import type { ComponentType, ReactNode } from "react";

export type StepKind = "concept" | "action" | "result" | "lab" | "quiz";

export type StepNote = { label: string; text: ReactNode; tone?: "accent" | "warn" };

export type LessonStep = {
    title: string;
    /** Short label for the timeline under the stage. */
    short: string;
    kind: StepKind;
    body: ReactNode;
    note?: StepNote;
    /** Index into the tour frames shown while this step is open. */
    frame: number;
};

export type QuizQuestion = {
    question: string;
    options: string[];
    answer: number;
    why: string;
};

export type SimulationProps<Input, Frame> = {
    input: Input;
    frame: Frame;
    frames: Frame[];
    frameIndex: number;
};

export type LabProps<Input> = { input: Input; setInput: (input: Input) => void };

export type Complexity = { best: string; average: string; worst: string; space: string };

export type Lesson<Input, Frame> = {
    id: string;
    title: string;
    chapterId: string;
    summary: string;
    complexity: Complexity;
    pseudocode: string[];
    defaultInput: Input;
    /** Every state the algorithm passes through for one input. */
    makeFrames: (input: Input) => Frame[];
    /** Frames used by the guided tour; defaults to makeFrames(defaultInput). */
    tourFrames?: Frame[];
    steps: LessonStep[];
    activeLines: (frame: Frame) => number[];
    describe: (frame: Frame, input: Input) => string;
    sideTitle: string;
    Scene: ComponentType<SimulationProps<Input, Frame>>;
    Side: ComponentType<SimulationProps<Input, Frame>>;
    Lab: ComponentType<LabProps<Input>>;
    quiz: QuizQuestion[];
};

// The registry stores lessons with different Input/Frame types side by side.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyLesson = Lesson<any, any>;

export type Chapter = { id: string; number: string; title: string };
