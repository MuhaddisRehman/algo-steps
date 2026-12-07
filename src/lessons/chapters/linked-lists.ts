import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "linked-lists": () => import("../linked-lists").then(module => module.linkedLists),
    "doubly-linked-lists": () =>
        import("../doubly-linked-lists").then(module => module.doublyLinkedLists),
    "fast-slow": () => import("../fast-slow").then(module => module.fastSlow),
    "reversing-a-list": () => import("../reversing-a-list").then(module => module.reversingAList),
    "merge-sorted-lists": () =>
        import("../merge-sorted-lists").then(module => module.mergeSortedLists),
    "lru-cache": () => import("../lru-cache").then(module => module.lruCache),
};
