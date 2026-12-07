import type { AnyLesson } from "../types";

import { resizing } from "../resizing";
import { hashTables } from "../hash-tables";
import { setsAndMaps } from "../sets-and-maps";
import { bloomFilters } from "../bloom-filters";
import { collisionHandling } from "../collision-handling";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [
    hashTables,
    collisionHandling,
    resizing,
    setsAndMaps,
    bloomFilters,
];
