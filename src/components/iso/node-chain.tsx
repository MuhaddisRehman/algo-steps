import type { ReactNode } from "react";
import type { NodeKey } from "./layout";
import type { BlockTone } from "./block";

import { Block } from "./block";
import { FloorText } from "./floor-text";
import { CHAIN } from "./chain-geometry";
import { FloorArrow } from "./floor-arrow";

export type ChainNode = {
    id: NodeKey;
    label: ReactNode;
    /** Floor position of the node's corner. */
    x: number;
    y?: number;
    /** Lift the node, for the one being created or removed. */
    z?: number;
    tone?: BlockTone;
};

export type ChainLink = {
    from: NodeKey;
    /** Target node, or null for a pointer to nothing (drawn as a short arrow and "null"). */
    to: NodeKey | null;
    isActive?: boolean;
    isFaded?: boolean;
    /** Sideways shift of the arrow, so a next and a prev pointer between two nodes both show. */
    lane?: number;
    /** Which way a null pointer sticks out. */
    nullSide?: "left" | "right";
};

type NodeChainProps = { nodes: ChainNode[]; links?: ChainLink[] };

type Box = { x: number; y: number };

const NULL_LENGTH = 0.9;

/** Distance from a node's centre to its edge along the direction (dx, dy). */
function edgeDistance(dx: number, dy: number): number {
    const alongX = Math.abs(dx) > 1e-6 ? CHAIN.width / 2 / Math.abs(dx) : Infinity;
    const alongY = Math.abs(dy) > 1e-6 ? CHAIN.depth / 2 / Math.abs(dy) : Infinity;
    return Math.min(alongX, alongY);
}

function centre(box: Box): [number, number] {
    return [box.x + CHAIN.width / 2, box.y + CHAIN.depth / 2];
}

/**
 * Linked-list nodes as blocks with pointer arrows on the floor between them. Arrows leave and
 * enter at the block edges, so nodes can be laid out in a row, on two rows or round a loop.
 */
export function NodeChain({ nodes, links = [] }: NodeChainProps) {
    const byId = new Map(nodes.map(node => [node.id, { x: node.x, y: node.y ?? 0 }]));
    const drawOrder = [...nodes].sort((a, b) => a.x + (a.y ?? 0) - (b.x + (b.y ?? 0)));

    return (
        <g>
            {links.map(link => {
                const from = byId.get(link.from);
                if (!from) return null;
                const [startX, startY] = centre(from);
                const lane = link.lane ?? 0;
                const key = `${link.from}->${link.to ?? "null"}`;
                if (link.to === null) {
                    const sign = link.nullSide === "left" ? -1 : 1;
                    const edgeX = startX + (sign * CHAIN.width) / 2;
                    const endX = edgeX + sign * NULL_LENGTH;
                    return (
                        <g key={key} style={{ opacity: link.isFaded ? 0.25 : 1 }}>
                            <FloorArrow
                                from={[edgeX, startY + lane, 0]}
                                to={[endX, startY + lane, 0]}
                                isActive={link.isActive}
                            />
                            <FloorText
                                at={[endX + sign * 0.55, startY + lane, 0]}
                                text="null"
                                size={13}
                            />
                        </g>
                    );
                }
                const to = byId.get(link.to);
                if (!to) return null;
                const [endX, endY] = centre(to);
                const length = Math.hypot(endX - startX, endY - startY) || 1;
                const dx = (endX - startX) / length;
                const dy = (endY - startY) / length;
                const leave = edgeDistance(dx, dy);
                const enter = edgeDistance(dx, dy) + 0.06;
                // shift sideways, perpendicular to the arrow
                const shiftX = -dy * lane;
                const shiftY = dx * lane;
                return (
                    <FloorArrow
                        key={key}
                        from={[startX + dx * leave + shiftX, startY + dy * leave + shiftY, 0]}
                        to={[endX - dx * enter + shiftX, endY - dy * enter + shiftY, 0]}
                        isActive={link.isActive}
                        isFaded={link.isFaded}
                    />
                );
            })}
            {drawOrder.map((node, index) => (
                <Block
                    key={node.id}
                    x={node.x}
                    y={node.y ?? 0}
                    z={node.z ?? 0}
                    w={CHAIN.width}
                    d={CHAIN.depth}
                    h={CHAIN.height}
                    label={node.label}
                    tone={node.tone ?? "plain"}
                    enterDelay={index * 60}
                />
            ))}
        </g>
    );
}
