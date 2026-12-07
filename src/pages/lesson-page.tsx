import { useCallback, useEffect, useMemo } from "react";

import type { AnyLesson } from "../lessons/types";
import type { CourseLesson } from "../lessons";

import { navigate } from "../lib/use-hash-route";
import { StepCard } from "../components/step-card";
import { LessonHeader } from "../components/lesson-header";
import { StepTimeline } from "../components/step-timeline";
import { PseudocodePanel } from "../components/pseudocode-panel";

type LessonPageProps = {
    lesson: CourseLesson;
    module: AnyLesson;
    stepIndex: number;
    nextLesson?: CourseLesson;
    completed: string[];
    onComplete: (lessonId: string) => void;
};

export function LessonPage({
    lesson,
    module,
    stepIndex,
    nextLesson,
    completed,
    onComplete,
}: LessonPageProps) {
    const { steps } = module;
    const safeIndex = Math.min(Math.max(stepIndex, 0), steps.length - 1);
    const step = steps[safeIndex];
    const isLast = safeIndex === steps.length - 1;

    useEffect(() => {
        if (isLast) onComplete(lesson.id);
    }, [isLast, lesson.id, onComplete]);

    const frames = useMemo(() => module.tourFrames ?? module.makeFrames(module.input), [module]);
    const frameIndex = Math.min(step.frame, frames.length - 1);
    const simulation = {
        input: module.input,
        frame: frames[frameIndex],
        frames,
        frameIndex,
        step: safeIndex,
        panel: step.panel,
    };

    const goTo = useCallback(
        (index: number) =>
            navigate(`${lesson.id}/${Math.min(Math.max(index, 0), steps.length - 1) + 1}`),
        [lesson.id, steps.length]
    );

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.target instanceof HTMLInputElement) return;
            if (document.querySelector(".finder")) return;
            if (event.key === "ArrowRight") {
                if (isLast && nextLesson) navigate(`${nextLesson.id}/1`);
                else goTo(safeIndex + 1);
            }
            if (event.key === "ArrowLeft") goTo(safeIndex - 1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [goTo, safeIndex, isLast, nextLesson]);

    const nextLabel = isLast ? nextLesson?.title : steps[safeIndex + 1]?.title;
    const onNext = () =>
        isLast && nextLesson ? navigate(`${nextLesson.id}/1`) : goTo(safeIndex + 1);
    const { Scene, Side } = module;
    const pages = useMemo(
        () => steps.map(item => ({ title: item.title, body: item.body, note: item.note })),
        [steps]
    );

    return (
        <>
            <main className="card lesson">
                <LessonHeader lesson={lesson} completed={completed} />
                <Scene {...simulation} />
                <StepTimeline
                    labels={steps.map(item => item.title)}
                    current={safeIndex}
                    onSelect={goTo}
                />
            </main>
            <aside className="rail">
                <StepCard
                    index={safeIndex}
                    kind={step.kind}
                    badge={step.badge}
                    pages={pages}
                    nextLabel={nextLabel}
                    isNextLesson={isLast}
                    onBack={() => goTo(safeIndex - 1)}
                    onNext={onNext}
                />
                <PseudocodePanel
                    lines={module.pseudocode}
                    activeLines={module.activeLines(simulation.frame)}
                    isHighlighted={step.panel === "code"}
                />
                <Side {...simulation} />
            </aside>
        </>
    );
}
