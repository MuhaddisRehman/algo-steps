import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "p-vs-np": () => import("../p-vs-np").then(module => module.pVsNp),
};
