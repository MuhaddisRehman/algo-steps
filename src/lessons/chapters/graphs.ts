import type { AnyLesson } from "../types";

import { unionFind } from "../union-find";
import { bellmanFord } from "../bellman-ford";
import { floydWarshall } from "../floyd-warshall";
import { shortestPaths } from "../shortest-paths";
import { primsAlgorithm } from "../prims-algorithm";
import { cycleDetection } from "../cycle-detection";
import { topologicalSort } from "../topological-sort";
import { depthFirstSearch } from "../depth-first-search";
import { breadthFirstSearch } from "../breadth-first-search";
import { connectedComponents } from "../connected-components";
import { graphRepresentation } from "../graph-representation";
import { minimumSpanningTrees } from "../minimum-spanning-trees";
import { stronglyConnectedComponents } from "../strongly-connected-components";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [
    graphRepresentation,
    breadthFirstSearch,
    depthFirstSearch,
    connectedComponents,
    cycleDetection,
    topologicalSort,
    stronglyConnectedComponents,
    shortestPaths,
    bellmanFord,
    floydWarshall,
    unionFind,
    minimumSpanningTrees,
    primsAlgorithm,
];
