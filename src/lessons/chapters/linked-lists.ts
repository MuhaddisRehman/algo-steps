import type { AnyLesson } from "../types";

import { fastSlow } from "../fast-slow";
import { lruCache } from "../lru-cache";
import { linkedLists } from "../linked-lists";
import { reversingAList } from "../reversing-a-list";
import { mergeSortedLists } from "../merge-sorted-lists";
import { doublyLinkedLists } from "../doubly-linked-lists";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [
    linkedLists,
    doublyLinkedLists,
    fastSlow,
    reversingAList,
    mergeSortedLists,
    lruCache,
];
