import type { AnyLesson } from "../types";

import { subsets } from "../subsets";
import { permutations } from "../permutations";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [subsets, permutations];
