import type { AnyLesson } from "../types";

import { huffmanCoding } from "../huffman-coding";
import { whenGreedyFails } from "../when-greedy-fails";
import { intervalScheduling } from "../interval-scheduling";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [intervalScheduling, huffmanCoding, whenGreedyFails];
