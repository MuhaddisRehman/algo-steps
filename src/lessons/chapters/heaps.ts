import type { AnyLesson } from "../types";

import { topK } from "../top-k";
import { binaryHeaps } from "../binary-heaps";
import { buildingAHeap } from "../building-a-heap";
import { priorityQueues } from "../priority-queues";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [binaryHeaps, buildingAHeap, priorityQueues, topK];
