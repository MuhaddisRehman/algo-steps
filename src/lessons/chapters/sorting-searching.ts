import type { AnyLesson } from "../types";

import { quickSort } from "../quick-sort";
import { mergeSort } from "../merge-sort";
import { quickselect } from "../quickselect";
import { simpleSorts } from "../simple-sorts";
import { binarySearch } from "../binary-search";
import { countingRadixSort } from "../counting-radix-sort";
import { stabilityAndLimits } from "../stability-and-limits";
import { binarySearchOnAnswer } from "../binary-search-on-answer";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [
    binarySearch,
    binarySearchOnAnswer,
    simpleSorts,
    mergeSort,
    quickSort,
    quickselect,
    countingRadixSort,
    stabilityAndLimits,
];
