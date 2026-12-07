import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "graph-representation": () =>
        import("../graph-representation").then(module => module.graphRepresentation),
    "breadth-first-search": () =>
        import("../breadth-first-search").then(module => module.breadthFirstSearch),
    "depth-first-search": () =>
        import("../depth-first-search").then(module => module.depthFirstSearch),
    "connected-components": () =>
        import("../connected-components").then(module => module.connectedComponents),
    "cycle-detection": () => import("../cycle-detection").then(module => module.cycleDetection),
    "topological-sort": () => import("../topological-sort").then(module => module.topologicalSort),
    "strongly-connected-components": () =>
        import("../strongly-connected-components").then(
            module => module.stronglyConnectedComponents
        ),
    "shortest-paths": () => import("../shortest-paths").then(module => module.shortestPaths),
    "bellman-ford": () => import("../bellman-ford").then(module => module.bellmanFord),
    "floyd-warshall": () => import("../floyd-warshall").then(module => module.floydWarshall),
    "union-find": () => import("../union-find").then(module => module.unionFind),
    "minimum-spanning-trees": () =>
        import("../minimum-spanning-trees").then(module => module.minimumSpanningTrees),
    "prims-algorithm": () => import("../prims-algorithm").then(module => module.primsAlgorithm),
};
