import type { ReactNode } from "react";
import type { BlockTone } from "./block";
import type { NodeKey, FloorPoint } from "./layout";

import { Block } from "./block";
import { FloorEdge } from "./floor-edge";
import { FloorArrow } from "./floor-arrow";
import { FloorText } from "./floor-text";

export type GraphNode = {
    id: NodeKey;
    at: FloorPoint;
    label?: ReactNode;
    tone?: BlockTone;
    /** Lift above the floor, for the node being looked at. */
    z?: number;
    h?: number;
};

export type GraphEdge = {
    from: NodeKey;
    to: NodeKey;
    isActive?: boolean;
    /** Draw an arrowhead at `to`. */
    isDirected?: boolean;
    isFaded?: boolean;
    /** Text painted on the floor at the middle of the edge, such as a weight. */
    label?: string;
};

type NodeGraphProps = {
    nodes: GraphNode[];
    edges?: GraphEdge[];
    /** Width and depth of each node block. */
    size?: number;
    height?: number;
};

/**
 * Nodes as blocks joined by lines on the floor: trees, heaps and graphs. Blocks are drawn back
 * to front so nearer ones cover farther ones.
 */
export function NodeGraph({ nodes, edges = [], size = 1.1, height = 0.6 }: NodeGraphProps) {
    const byId = new Map(nodes.map(node => [node.id, node]));
    const centre = (node: GraphNode): [number, number, number] => [
        node.at[0] + size / 2,
        node.at[1] + size / 2,
        0,
    ];
    const drawOrder = [...nodes].sort((a, b) => a.at[0] + a.at[1] - (b.at[0] + b.at[1]));

    return (
        <g>
            {edges.map(edge => {
                const from = byId.get(edge.from);
                const to = byId.get(edge.to);
                if (!from || !to) return null;
                const start = centre(from);
                const end = centre(to);
                const key = `${edge.from}->${edge.to}`;
                const middle: [number, number, number] = [
                    (start[0] + end[0]) / 2,
                    (start[1] + end[1]) / 2,
                    0,
                ];
                if (edge.isDirected) {
                    // stop the arrowhead at the target block's edge instead of its centre
                    const dx = end[0] - start[0];
                    const dy = end[1] - start[1];
                    const length = Math.hypot(dx, dy) || 1;
                    const trim = (size / 2) * 1.2;
                    const tip: [number, number, number] = [
                        end[0] - (dx / length) * trim,
                        end[1] - (dy / length) * trim,
                        0,
                    ];
                    return (
                        <g key={key}>
                            <FloorArrow
                                from={start}
                                to={tip}
                                isActive={edge.isActive}
                                isFaded={edge.isFaded}
                            />
                            {edge.label ? <FloorText at={middle} text={edge.label} /> : null}
                        </g>
                    );
                }
                return (
                    <g key={key} style={{ opacity: edge.isFaded ? 0.25 : 1 }}>
                        <FloorEdge from={start} to={end} isActive={edge.isActive} />
                        {edge.label ? (
                            <FloorText at={middle} text={edge.label} isAccent={edge.isActive} />
                        ) : null}
                    </g>
                );
            })}
            {drawOrder.map(node => (
                <Block
                    key={node.id}
                    x={node.at[0]}
                    y={node.at[1]}
                    z={node.z ?? 0}
                    w={size}
                    d={size}
                    h={node.h ?? height}
                    label={node.label}
                    tone={node.tone ?? "plain"}
                />
            ))}
        </g>
    );
}
