import type { AnyLesson } from "./types";

import { bigO } from "./big-o";
import { bubbleSort } from "./bubble-sort";
import { twoPointers } from "./two-pointers";
import { binarySearch } from "./binary-search";
import { balancedBrackets } from "./balanced-brackets";
import { breadthFirstSearch } from "./breadth-first-search";

/** Every lesson, in course order. */
export const LESSONS: AnyLesson[] = [
    bigO,
    binarySearch,
    twoPointers,
    bubbleSort,
    balancedBrackets,
    breadthFirstSearch,
];
