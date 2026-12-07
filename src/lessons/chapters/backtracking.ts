import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    subsets: () => import("../subsets").then(module => module.subsets),
    permutations: () => import("../permutations").then(module => module.permutations),
    "n-queens": () => import("../n-queens").then(module => module.nQueens),
    maze: () => import("../maze").then(module => module.maze),
};
