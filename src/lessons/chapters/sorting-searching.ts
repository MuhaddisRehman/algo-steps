import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "binary-search": () => import("../binary-search").then(module => module.binarySearch),
    "binary-search-on-answer": () =>
        import("../binary-search-on-answer").then(module => module.binarySearchOnAnswer),
    "simple-sorts": () => import("../simple-sorts").then(module => module.simpleSorts),
    "merge-sort": () => import("../merge-sort").then(module => module.mergeSort),
    "quick-sort": () => import("../quick-sort").then(module => module.quickSort),
    quickselect: () => import("../quickselect").then(module => module.quickselect),
    "counting-radix-sort": () =>
        import("../counting-radix-sort").then(module => module.countingRadixSort),
    "stability-and-limits": () =>
        import("../stability-and-limits").then(module => module.stabilityAndLimits),
};
