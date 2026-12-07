import type { AnyLesson, LessonLoader } from "./types";
import type { CatalogueEntry, Chapter } from "./catalogue";

import { LOADERS as bits } from "./chapters/bits";
import { CATALOGUE, CHAPTERS } from "./catalogue";
import { LOADERS as trees } from "./chapters/trees";
import { LOADERS as heaps } from "./chapters/heaps";
import { LOADERS as arrays } from "./chapters/arrays";
import { LOADERS as graphs } from "./chapters/graphs";
import { LOADERS as greedy } from "./chapters/greedy";
import { LOADERS as hashing } from "./chapters/hashing";
import { LOADERS as foundations } from "./chapters/foundations";
import { LOADERS as linkedLists } from "./chapters/linked-lists";
import { LOADERS as backtracking } from "./chapters/backtracking";
import { LOADERS as stacksQueues } from "./chapters/stacks-queues";
import { LOADERS as hardProblems } from "./chapters/hard-problems";
import { LOADERS as sortingSearching } from "./chapters/sorting-searching";
import { LOADERS as dynamicProgramming } from "./chapters/dynamic-programming";

/** A loader for every built lesson, keyed by lesson id. */
const LOADERS: Record<string, LessonLoader> = {
    ...foundations,
    ...arrays,
    ...linkedLists,
    ...stacksQueues,
    ...hashing,
    ...trees,
    ...heaps,
    ...graphs,
    ...sortingSearching,
    ...greedy,
    ...backtracking,
    ...dynamicProgramming,
    ...bits,
    ...hardProblems,
};

export type CourseLesson = CatalogueEntry & {
    chapter: Chapter;
    /** Position inside its chapter, starting at 1. */
    number: number;
    chapterSize: number;
    /** Whether the lesson has a module, rather than a "coming soon" page. */
    isBuilt: boolean;
};

/** All 86 lessons in course order, joined with their built module when there is one. */
export const COURSE: CourseLesson[] = CATALOGUE.map(entry => {
    const chapter = CHAPTERS.find(item => item.id === entry.chapterId) as Chapter;
    const siblings = CATALOGUE.filter(item => item.chapterId === entry.chapterId);
    return {
        ...entry,
        chapter,
        number: siblings.indexOf(entry) + 1,
        chapterSize: siblings.length,
        isBuilt: entry.id in LOADERS,
    };
});

export const TOTAL_STEPS = COURSE.reduce(
    (sum, lesson) => sum + (lesson.isBuilt ? lesson.stepCount : 0),
    0
);

const loading = new Map<string, Promise<AnyLesson>>();

/** Loads a lesson's module once and caches it. Rejects for a lesson that is not built. */
export function loadLesson(id: string): Promise<AnyLesson> {
    const cached = loading.get(id);
    if (cached) return cached;
    const loader = LOADERS[id];
    if (!loader) return Promise.reject(new Error(`${id}: no lesson module`));
    const promise = loader().then(lesson => {
        const entry = COURSE.find(item => item.id === id);
        if (import.meta.env.DEV && entry && entry.stepCount !== lesson.steps.length)
            console.error(
                `${id}: catalogue says ${entry.stepCount} steps, the module has ${lesson.steps.length}`
            );
        return lesson;
    });
    // a failed chunk (such as a dropped connection) may be retried on the next visit
    promise.catch(() => loading.delete(id));
    loading.set(id, promise);
    return promise;
}

/** Loads every built lesson, keyed by id, for searching step titles. */
export async function loadAllLessons(): Promise<Map<string, AnyLesson>> {
    const built = COURSE.filter(lesson => lesson.isBuilt);
    const modules = await Promise.all(built.map(lesson => loadLesson(lesson.id)));
    return new Map(built.map((lesson, index) => [lesson.id, modules[index]]));
}

export function findLesson(id: string | undefined): CourseLesson {
    return COURSE.find(lesson => lesson.id === id) ?? COURSE[0];
}

export function nextLessonAfter(id: string): CourseLesson | undefined {
    return COURSE[COURSE.findIndex(lesson => lesson.id === id) + 1];
}
