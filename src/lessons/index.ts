import type { AnyLesson } from "./types";
import type { CatalogueEntry, Chapter } from "./catalogue";

import { bigO } from "./big-o";
import { pVsNp } from "./p-vs-np";
import { subsets } from "./subsets";
import { gridPaths } from "./grid-paths";
import { hashTables } from "./hash-tables";
import { binaryHeaps } from "./binary-heaps";
import { linkedLists } from "./linked-lists";
import { bitsAndMasks } from "./bits-and-masks";
import { binarySearchTrees } from "./binary-search-trees";
import { intervalScheduling } from "./interval-scheduling";
import { simpleSorts } from "./simple-sorts";
import { twoPointers } from "./two-pointers";
import { binarySearch } from "./binary-search";
import { CATALOGUE, CHAPTERS } from "./catalogue";
import { balancedBrackets } from "./balanced-brackets";
import { breadthFirstSearch } from "./breadth-first-search";

const BUILT: AnyLesson[] = [
    bigO,
    twoPointers,
    linkedLists,
    balancedBrackets,
    hashTables,
    binarySearchTrees,
    binaryHeaps,
    breadthFirstSearch,
    binarySearch,
    simpleSorts,
    intervalScheduling,
    subsets,
    gridPaths,
    bitsAndMasks,
    pVsNp,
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
