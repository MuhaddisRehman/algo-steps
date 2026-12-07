import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    memoization: () => import("../memoization").then(module => module.memoization),
    tabulation: () => import("../tabulation").then(module => module.tabulation),
    "grid-paths": () => import("../grid-paths").then(module => module.gridPaths),
    knapsack: () => import("../knapsack").then(module => module.knapsack),
    "coin-change": () => import("../coin-change").then(module => module.coinChange),
    "longest-increasing-subsequence": () =>
        import("../longest-increasing-subsequence").then(
            module => module.longestIncreasingSubsequence
        ),
    sequences: () => import("../sequences").then(module => module.sequences),
    "edit-distance": () => import("../edit-distance").then(module => module.editDistance),
};
