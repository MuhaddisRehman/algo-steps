import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    arrays: () => import("../arrays").then(module => module.arrays),
    "dynamic-arrays": () => import("../dynamic-arrays").then(module => module.dynamicArrays),
    "two-pointers": () => import("../two-pointers").then(module => module.twoPointers),
    "sliding-window": () => import("../sliding-window").then(module => module.slidingWindow),
    "prefix-sums": () => import("../prefix-sums").then(module => module.prefixSums),
    "maximum-subarray": () => import("../maximum-subarray").then(module => module.maximumSubarray),
    "merge-intervals": () => import("../merge-intervals").then(module => module.mergeIntervals),
    "pattern-matching": () => import("../pattern-matching").then(module => module.patternMatching),
    kmp: () => import("../kmp").then(module => module.kmp),
    matrices: () => import("../matrices").then(module => module.matrices),
};
