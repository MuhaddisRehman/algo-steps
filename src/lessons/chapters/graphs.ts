import type { AnyLesson } from "../types";

import { depthFirstSearch } from "../depth-first-search";
import { breadthFirstSearch } from "../breadth-first-search";
import { graphRepresentation } from "../graph-representation";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [graphRepresentation, breadthFirstSearch, depthFirstSearch];
