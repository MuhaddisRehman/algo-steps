import type { ReactNode } from "react";
import type { BlockTone } from "../components/iso/block";
import type { FloorPoint, NodeKey } from "../components/iso/layout";
import type { GraphEdge, GraphNode } from "../components/iso/node-graph";

import { FloorText } from "../components/iso/floor-text";
import { TREE_GAP, heapPosition } from "../components/iso/layout";

/** Shared drawing for the heap chapter: an array drawn as a complete binary tree. */

export type HeapLook = { tone?: BlockTone; z?: number; label?: ReactNode };

type HeapTreeOptions = {
    /** Width of the tree in world units. */
    width?: number;
    /** Floor offset of the whole tree. */
    origin?: FloorPoint;
    /** Node id for a slot. Defaults to the value, so a value keeps its block when it moves. */
    id?: (index: number) => NodeKey;
    look?: (index: number) => HeapLook;
    isActiveEdge?: (parent: number, child: number) => boolean;
};

export const NODE_SIZE = 1.1;

/** Floor position of heap slot `index`, shifted by `origin`. */
export function heapSpot(index: number, width = 8, origin: FloorPoint = [0, 0]): FloorPoint {
    const [x, y] = heapPosition(index, width, NODE_SIZE);
    return [x + origin[0], y + origin[1]];
}

/** Point above the middle of slot `index`, for pinning a tag. */
export function heapTop(
    index: number,
    width = 8,
    origin: FloorPoint = [0, 0],
    height = 0.6
): [number, number, number] {
    const [x, y] = heapSpot(index, width, origin);
    return [x + NODE_SIZE / 2, y + NODE_SIZE / 2, height];
}

/** Nodes and parent edges for a heap stored in `values`, ready for NodeGraph. */
export function heapTree(
    values: number[],
    { width = 8, origin = [0, 0], id = index => values[index], look, isActiveEdge }: HeapTreeOptions
): { nodes: GraphNode[]; edges: GraphEdge[] } {
    const nodes = values.map((value, index) => {
        const style = look?.(index) ?? {};
        return {
            id: id(index),
            at: heapSpot(index, width, origin),
            label: style.label ?? value,
            tone: style.tone,
            z: style.z,
        };
    });
    const edges = values.slice(1).map((_, offset) => {
        const child = offset + 1;
        const parent = Math.floor((child - 1) / 2);
        return {
            from: id(parent),
            to: id(child),
            isActive: isActiveEdge?.(parent, child) ?? false,
        };
    });
    return { nodes, edges };
}

/** "depth 0", "depth 1"… painted on the floor left of each level of the tree. */
export function DepthLabels({ count, origin = [0, 0] }: { count: number; origin?: FloorPoint }) {
    const levels = count > 0 ? Math.floor(Math.log2(count)) + 1 : 0;
    return (
        <>
            {Array.from({ length: levels }, (_, depth) => (
                <FloorText
                    key={depth}
                    at={[origin[0] - 1.2, origin[1] + depth * TREE_GAP.y + NODE_SIZE / 2, 0]}
                    text={`depth ${depth}`}
                    size={12}
                />
            ))}
        </>
    );
}
