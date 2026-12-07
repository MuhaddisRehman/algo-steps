import { SHELF } from "./shelf-geometry";

/** Layout maths for the shared scene pieces (rows, grids, trees and graphs), in world units. */

export type NodeKey = string | number;

/** Floor position of a node's corner, in world units. */
export type FloorPoint = [x: number, y: number];

/** World x of slot `index` in a row with this gap. */
export function slotX(index: number, gap = 1.2): number {
    return index * gap;
}

/** Height of the top of a block resting on the shelf. */
export function onShelf(blockHeight = 1): number {
    return SHELF.height + blockHeight;
}

/** Floor position of the cell at (row, column). Columns run along x, rows along y. */
export function cellAt(row: number, column: number, gap = 1.15): [number, number] {
    return [column * gap, row * gap];
}

/** Spacing for tree layouts, in world units. */
export const TREE_GAP = { x: 1.5, y: 2.4 };

/** Position of heap slot `index` (0 is the root) in a tree `width` units wide. */
export function heapPosition(index: number, width = 8, size = 1.1): FloorPoint {
    const depth = Math.floor(Math.log2(index + 1));
    const position = index + 1 - 2 ** depth;
    const slot = width / 2 ** depth;
    return [(position + 0.5) * slot - size / 2, depth * TREE_GAP.y];
}

/**
 * Lays a binary tree out by in-order position: x follows the sorted order, y the depth. Works
 * for any tree given each node's left and right child.
 */
export function binaryTreeLayout(
    root: NodeKey | undefined,
    left: (node: NodeKey) => NodeKey | undefined,
    right: (node: NodeKey) => NodeKey | undefined
): Map<NodeKey, FloorPoint> {
    const positions = new Map<NodeKey, FloorPoint>();
    let column = 0;
    const visit = (node: NodeKey | undefined, depth: number) => {
        if (node === undefined) return;
        visit(left(node), depth + 1);
        positions.set(node, [column * TREE_GAP.x, depth * TREE_GAP.y]);
        column += 1;
        visit(right(node), depth + 1);
    };
    visit(root, 0);
    return positions;
}

/**
 * Lays out a tree with any number of children (tries, recursion trees): leaves sit side by
 * side and each parent is centred over its children.
 */
export function treeLayout(
    root: NodeKey,
    children: (node: NodeKey) => NodeKey[]
): Map<NodeKey, FloorPoint> {
    const positions = new Map<NodeKey, FloorPoint>();
    let nextLeaf = 0;
    const visit = (node: NodeKey, depth: number): number => {
        const kids = children(node);
        let x: number;
        if (kids.length === 0) {
            x = nextLeaf * TREE_GAP.x;
            nextLeaf += 1;
        } else {
            const xs = kids.map(kid => visit(kid, depth + 1));
            x = (xs[0] + xs[xs.length - 1]) / 2;
        }
        positions.set(node, [x, depth * TREE_GAP.y]);
        return x;
    };
    visit(root, 0);
    return positions;
}

/** Spreads `count` nodes evenly around a circle on the floor, starting at the back. */
export function circleLayout(count: number, radius = 3.4): FloorPoint[] {
    return Array.from({ length: count }, (_, index) => {
        const angle = (index / count) * Math.PI * 2 - Math.PI * 0.75;
        return [radius + Math.cos(angle) * radius, radius + Math.sin(angle) * radius];
    });
}
