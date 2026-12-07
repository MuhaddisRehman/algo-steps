import type { AnyLesson } from "../types";

import { hashTables } from "../hash-tables";
import { collisionHandling } from "../collision-handling";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [hashTables, collisionHandling];
