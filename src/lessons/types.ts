import type { ComponentType, ReactNode } from "react";

export type StepKind = "concept" | "problem" | "step" | "result" | "cost" | "idea" | "warning";

export type NoteTone = "notice" | "warn" | "scale" | "idea";

export type StepNote = { label: string; text: ReactNode; tone?: NoteTone };

export type LessonStep = {
    title: string;
    /** Short label for the timeline under the stage. */
    short: string;
    kind: StepKind;
    /** Text for the badge at the top of the step card, such as "Insert · 1 of 3". Defaults to the
     * kind's name. */
    badge?: string;
    body: ReactNode;
    note?: StepNote;
    /** Index into the tour frames shown while this step is open. */
    frame: number;
    /** Id of a side panel to outline while this step is open. */
    panel?: string;
};

export type SimulationProps<Input, Frame> = {
    input: Input;
    frame: Frame;
    frames: Frame[];
    frameIndex: number;
    /** Zero-based index of the open step. */
    step: number;
    /** Side panel the open step points at, if any. */
    panel?: string;
};

export type Lesson<Input, Frame> = {
    /** Matches an id in the course catalogue. */
    id: string;
    pseudocode: string[];
    input: Input;
    /** Every state the algorithm passes through for the input. */
    makeFrames: (input: Input) => Frame[];
    /** Frames used by the tour when they are not simply makeFrames(input). */
    tourFrames?: Frame[];
    steps: LessonStep[];
    activeLines: (frame: Frame) => number[];
    Scene: ComponentType<SimulationProps<Input, Frame>>;
    /** Renders one or more SidePanel cards. */
    Side: ComponentType<SimulationProps<Input, Frame>>;
};

// The registry stores lessons with different Input/Frame types side by side.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyLesson = Lesson<any, any>;

/** Loads a lesson module on demand, so each lesson is its own chunk. */
export type LessonLoader = () => Promise<AnyLesson>;
