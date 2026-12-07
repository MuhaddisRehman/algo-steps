import type { AnyLesson } from "./types";
import type { CatalogueEntry, Chapter } from "./catalogue";

import { LESSONS as bits } from "./chapters/bits";
import { CATALOGUE, CHAPTERS } from "./catalogue";
import { LESSONS as trees } from "./chapters/trees";
import { LESSONS as heaps } from "./chapters/heaps";
import { LESSONS as arrays } from "./chapters/arrays";
import { LESSONS as graphs } from "./chapters/graphs";
import { LESSONS as greedy } from "./chapters/greedy";
import { LESSONS as hashing } from "./chapters/hashing";
import { LESSONS as foundations } from "./chapters/foundations";
import { LESSONS as linkedLists } from "./chapters/linked-lists";
import { LESSONS as backtracking } from "./chapters/backtracking";
import { LESSONS as stacksQueues } from "./chapters/stacks-queues";
import { LESSONS as hardProblems } from "./chapters/hard-problems";
import { LESSONS as sortingSearching } from "./chapters/sorting-searching";
import { LESSONS as dynamicProgramming } from "./chapters/dynamic-programming";

/** Every built lesson. Each chapter file lists its own, so lessons can be added in parallel. */
const BUILT: AnyLesson[] = [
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
];

const MODULES = new Map(BUILT.map(lesson => [lesson.id, lesson]));

export type CourseLesson = CatalogueEntry & {
    chapter: Chapter;
    /** Position inside its chapter, starting at 1. */
    number: number;
    chapterSize: number;
    module?: AnyLesson;
    stepCount: number;
};

/** All 86 lessons in course order, joined with their built module when there is one. */
export const COURSE: CourseLesson[] = CATALOGUE.map(entry => {
    const chapter = CHAPTERS.find(item => item.id === entry.chapterId) as Chapter;
    const siblings = CATALOGUE.filter(item => item.chapterId === entry.chapterId);
    const module = MODULES.get(entry.id);
    return {
        ...entry,
        chapter,
        number: siblings.indexOf(entry) + 1,
        chapterSize: siblings.length,
        module,
        stepCount: module?.steps.length ?? 0,
    };
});

export const TOTAL_STEPS = COURSE.reduce((sum, lesson) => sum + lesson.stepCount, 0);

export function findLesson(id: string | undefined): CourseLesson {
    return COURSE.find(lesson => lesson.id === id) ?? COURSE[0];
}

export function nextLessonAfter(id: string): CourseLesson | undefined {
    return COURSE[COURSE.findIndex(lesson => lesson.id === id) + 1];
}
