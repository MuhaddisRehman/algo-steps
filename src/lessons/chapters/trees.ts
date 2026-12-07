import type { LessonLoader } from "../types";

/** Built lessons of this chapter, in course order. Each loads as its own chunk on first visit. */
export const LOADERS: Record<string, LessonLoader> = {
    "binary-trees": () => import("../binary-trees").then(module => module.binaryTrees),
    "tree-traversals": () => import("../tree-traversals").then(module => module.treeTraversals),
    "lowest-common-ancestor": () =>
        import("../lowest-common-ancestor").then(module => module.lowestCommonAncestor),
    "binary-search-trees": () =>
        import("../binary-search-trees").then(module => module.binarySearchTrees),
    "bst-deletion": () => import("../bst-deletion").then(module => module.bstDeletion),
    "balanced-trees": () => import("../balanced-trees").then(module => module.balancedTrees),
    tries: () => import("../tries").then(module => module.tries),
    "segment-trees": () => import("../segment-trees").then(module => module.segmentTrees),
};
