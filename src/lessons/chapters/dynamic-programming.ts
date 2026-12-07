import type { AnyLesson } from "../types";

import { gridPaths } from "../grid-paths";
import { memoization } from "../memoization";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [memoization, gridPaths];
