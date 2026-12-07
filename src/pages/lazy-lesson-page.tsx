import type { ComponentProps, ComponentType, LazyExoticComponent } from "react";

import { lazy, Suspense, useEffect } from "react";

import { LessonPage } from "./lesson-page";
import { Stage } from "../components/iso/stage";
import { loadLesson, type CourseLesson } from "../lessons";
import { LessonHeader } from "../components/lesson-header";

type LazyLessonPageProps = Omit<ComponentProps<typeof LessonPage>, "module">;

type LessonComponent = LazyExoticComponent<ComponentType<LazyLessonPageProps>>;

/** One lazy component per lesson, made once, so React keeps it between renders. */
const PAGES = new Map<string, LessonComponent>();

function pageFor(lessonId: string): LessonComponent {
    const existing = PAGES.get(lessonId);
    if (existing) return existing;
    const page = lazy(async () => {
        const module = await loadLesson(lessonId);
        function LoadedLessonPage(props: LazyLessonPageProps) {
            return <LessonPage {...props} module={module} />;
        }
        return { default: LoadedLessonPage };
    });
    PAGES.set(lessonId, page);
    return page;
}

/** Same frame as a lesson while its chunk loads, so nothing on the page jumps. */
function LessonLoading({ lesson, completed }: { lesson: CourseLesson; completed: string[] }) {
    return (
        <>
            <main className="card lesson" aria-busy="true">
                <LessonHeader lesson={lesson} completed={completed} />
                <Stage label={lesson.title}>{null}</Stage>
            </main>
            <aside className="rail" />
        </>
    );
}

/**
 * The lesson page with its lesson code loaded on demand. The next lesson is fetched in the
 * background once this one is showing, so "Next lesson" opens without a wait.
 */
export function LazyLessonPage(props: LazyLessonPageProps) {
    const { lesson, nextLesson, completed } = props;
    const Page = pageFor(lesson.id);

    useEffect(() => {
        if (!nextLesson?.isBuilt) return undefined;
        const handle = window.setTimeout(() => {
            loadLesson(nextLesson.id).catch(() => undefined);
        }, 1500);
        return () => window.clearTimeout(handle);
    }, [nextLesson]);

    return (
        <Suspense fallback={<LessonLoading lesson={lesson} completed={completed} />}>
            <Page {...props} />
        </Suspense>
    );
}
