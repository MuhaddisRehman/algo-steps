import type { AnyLesson } from "../types";

import { kmp } from "../kmp";
import { arrays } from "../arrays";
import { matrices } from "../matrices";
import { prefixSums } from "../prefix-sums";
import { twoPointers } from "../two-pointers";
import { dynamicArrays } from "../dynamic-arrays";
import { slidingWindow } from "../sliding-window";
import { mergeIntervals } from "../merge-intervals";
import { maximumSubarray } from "../maximum-subarray";
import { patternMatching } from "../pattern-matching";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [
    arrays,
    dynamicArrays,
    twoPointers,
    slidingWindow,
    prefixSums,
    maximumSubarray,
    mergeIntervals,
    patternMatching,
    kmp,
    matrices,
];
