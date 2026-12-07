import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "hash-tables": () => import("../hash-tables").then(module => module.hashTables),
    "collision-handling": () =>
        import("../collision-handling").then(module => module.collisionHandling),
    resizing: () => import("../resizing").then(module => module.resizing),
    "sets-and-maps": () => import("../sets-and-maps").then(module => module.setsAndMaps),
    "bloom-filters": () => import("../bloom-filters").then(module => module.bloomFilters),
};
