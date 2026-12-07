import type { AnyLesson } from "../types";

import { tries } from "../tries";
import { bstDeletion } from "../bst-deletion";
import { binaryTrees } from "../binary-trees";
import { segmentTrees } from "../segment-trees";
import { balancedTrees } from "../balanced-trees";
import { treeTraversals } from "../tree-traversals";
import { binarySearchTrees } from "../binary-search-trees";
import { lowestCommonAncestor } from "../lowest-common-ancestor";

/** Built lessons of this chapter, in course order. */
export const LESSONS: AnyLesson[] = [
    binaryTrees,
    treeTraversals,
    lowestCommonAncestor,
    binarySearchTrees,
    bstDeletion,
    balancedTrees,
    tries,
    segmentTrees,
];
