import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { AnyLesson, Chapter, LessonStep } from "../lessons/types";

import { navigate } from "../lib/use-hash-route";
import { Player } from "../components/player";
import { StepCard } from "../components/step-card";
import { QuizPanel } from "../components/quiz-panel";
import { StepTimeline } from "../components/step-timeline";
import { PseudocodePanel } from "../components/pseudocode-panel";

type LessonPageProps = {
    lesson: AnyLesson;
    chapter: Chapter;
    lessonNumber: number;
    chapterSize: number;
    stepIndex: number;
    nextLesson?: AnyLesson;
    onComplete: (lessonId: string) => void;
};

// The lab and the quiz are appended to every lesson; they show the last tour frame by default.
const LAST_FRAME = Number.MAX_SAFE_INTEGER;
const LAB_STEP: LessonStep = {
    title: "Try it yourself",
    short: "Try it",
    kind: "lab",
    frame: LAST_FRAME,
    body: null,
};
const QUIZ_STEP: LessonStep = {
    title: "Check yourself",
    short: "Quiz",
    kind: "quiz",
    frame: LAST_FRAME,
    body: null,
};

export function LessonPage(props: LessonPageProps) {
    const { lesson, chapter, lessonNumber, chapterSize, stepIndex, nextLesson, onComplete } = props;
    const steps = [...lesson.steps, LAB_STEP, QUIZ_STEP];
    const safeIndex = Math.min(Math.max(stepIndex, 0), steps.length - 1);
    const step = steps[safeIndex];
    const isLab = step.kind === "lab";
    const previousIndex = useRef(safeIndex);
    const direction = safeIndex >= previousIndex.current ? "right" : "left";
    useEffect(() => {
        previousIndex.current = safeIndex;
    }, [safeIndex]);

    const [labInput, setLabInput] = useState(lesson.defaultInput);
    const [labFrameIndex, setLabFrameIndex] = useState(0);
    const tourFrames = useMemo(
        () => lesson.tourFrames ?? lesson.makeFrames(lesson.defaultInput),
        [lesson]
    );
    const labFrames = useMemo(() => lesson.makeFrames(labInput), [lesson, labInput]);

    const frames = isLab ? labFrames : tourFrames;
    const input = isLab ? labInput : lesson.defaultInput;
    const frameIndex = isLab
        ? Math.min(labFrameIndex, labFrames.length - 1)
        : Math.min(step.frame, tourFrames.length - 1);
    const frame = frames[frameIndex];
    const simulation = { input, frame, frames, frameIndex };

    const goTo = useCallback(
        (index: number) =>
            navigate(`${lesson.id}/${Math.min(Math.max(index, 0), steps.length - 1) + 1}`),
        [lesson.id, steps.length]
    );
    const handleComplete = useCallback(() => onComplete(lesson.id), [onComplete, lesson.id]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.target instanceof HTMLInputElement) return;
            if (event.key === "ArrowRight") goTo(safeIndex + 1);
            if (event.key === "ArrowLeft") goTo(safeIndex - 1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [goTo, safeIndex]);

    const isLast = safeIndex === steps.length - 1;
    let nextLabel: string | undefined = steps[safeIndex + 1]?.title;
    if (isLast && nextLesson) nextLabel = nextLesson.title;
    const onNext = () =>
        isLast && nextLesson ? navigate(`${nextLesson.id}/1`) : goTo(safeIndex + 1);
    const { Scene, Side, Lab } = lesson;

    return (
        <>
            <main className="centre">
                <div className="lesson-head fresh">
                    <h1>{lesson.title}</h1>
                    <div className="lesson-meta">
                        <span className="chip">{chapter.number}</span>
                        <strong>{chapter.title}</strong>
                        <div>
                            LESSON {lessonNumber} OF {chapterSize}
                        </div>
                    </div>
                </div>
                <Scene {...simulation} />
                <StepTimeline
                    labels={steps.map(item => item.short)}
                    current={safeIndex}
                    onSelect={goTo}
                />
            </main>
            <aside className="rail">
                <StepCard
                    index={safeIndex}
                    total={steps.length}
                    kind={step.kind}
                    title={step.title}
                    note={step.note}
                    nextLabel={nextLabel}
                    direction={direction}
                    onBack={() => goTo(safeIndex - 1)}
                    onNext={onNext}
                >
                    {step.kind === "lab" ? (
                        <>
                            <p>Change the input, then press Play or scrub through the run.</p>
                            <Lab
                                input={labInput}
                                setInput={next => {
                                    setLabInput(next);
                                    setLabFrameIndex(0);
                                }}
                            />
                            <div style={{ margin: "12px 0 8px" }}>
                                <Player
                                    frameIndex={frameIndex}
                                    frameCount={labFrames.length}
                                    onChange={setLabFrameIndex}
                                />
                            </div>
                            <p className="frame-text">{lesson.describe(frame, input)}</p>
                        </>
                    ) : null}
                    {step.kind === "quiz" ? (
                        <QuizPanel
                            key={lesson.id}
                            questions={lesson.quiz}
                            onComplete={handleComplete}
                        />
                    ) : null}
                    {step.body}
                </StepCard>
                <PseudocodePanel
                    lines={lesson.pseudocode}
                    activeLines={lesson.activeLines(frame)}
                />
                <section className="card fresh">
                    <h2>{lesson.sideTitle}</h2>
                    <Side {...simulation} />
                </section>
            </aside>
        </>
    );
}
