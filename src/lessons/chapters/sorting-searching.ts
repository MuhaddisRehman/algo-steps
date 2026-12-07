import type { AnyLesson } from "../types";

import { mergeSort } from "../merge-sort";
import { simpleSorts } from "../simple-sorts";
import { binarySearch } from "../binary-search";
import { binarySearchOnAnswer } from "../binary-search-on-answer";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [binarySearch, binarySearchOnAnswer, simpleSorts, mergeSort];
