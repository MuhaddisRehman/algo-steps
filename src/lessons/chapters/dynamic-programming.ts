import type { AnyLesson } from "../types";

import { knapsack } from "../knapsack";
import { sequences } from "../sequences";
import { gridPaths } from "../grid-paths";
import { tabulation } from "../tabulation";
import { coinChange } from "../coin-change";
import { memoization } from "../memoization";
import { editDistance } from "../edit-distance";
import { longestIncreasingSubsequence } from "../longest-increasing-subsequence";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [
    memoization,
    tabulation,
    gridPaths,
    knapsack,
    coinChange,
    longestIncreasingSubsequence,
    sequences,
    editDistance,
];
