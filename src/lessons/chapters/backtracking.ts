import type { AnyLesson } from "../types";

import { maze } from "../maze";
import { nQueens } from "../n-queens";
import { subsets } from "../subsets";
import { permutations } from "../permutations";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [subsets, permutations, nQueens, maze];
