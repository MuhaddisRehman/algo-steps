import type { AnyLesson } from "../types";

import { gridPaths } from "../grid-paths";
import { tabulation } from "../tabulation";
import { memoization } from "../memoization";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [memoization, tabulation, gridPaths];
