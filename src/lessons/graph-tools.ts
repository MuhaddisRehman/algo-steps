import type { FloorPoint } from "../components/iso/layout";

/** Shared data helpers for the graph chapter: edge lists, neighbours and node placement. */

export type Link = { from: string; to: string; weight?: number };

/** Distance between grid points of a graph drawing, in world units. */
export const GRAPH_SPACING = 2.6;

/** Width and depth of a graph node block (NodeGraph's default). */
export const GRAPH_NODE = 1.1;

/** Floor spot of a node placed on a coarse grid. */
export function spot([column, row]: [number, number], spacing = GRAPH_SPACING): FloorPoint {
    return [column * spacing, row * spacing];
}

/** Point above the middle of a node at `at`, for pinning a tag. */
export function nodeTop(at: FloorPoint, height = 0.6): [number, number, number] {
    return [at[0] + GRAPH_NODE / 2, at[1] + GRAPH_NODE / 2, height];
}

/** Neighbours of `node`, sorted by name. Undirected links count both ways. */
export function neighboursOf(links: Link[], node: string, isDirected = false): string[] {
    const found = links.flatMap(link => {
        if (link.from === node) return [link.to];
        if (!isDirected && link.to === node) return [link.from];
        return [];
    });
    return found.sort();
}

/** True when `link` joins a and b (in that order when directed). */
export function isLink(link: Link, a: string, b: string, isDirected = false): boolean {
    if (link.from === a && link.to === b) return true;
    return !isDirected && link.from === b && link.to === a;
}

/** The link joining a and b, if any. */
export function findLink(
    links: Link[],
    a: string,
    b: string,
    isDirected = false
): Link | undefined {
    return links.find(link => isLink(link, a, b, isDirected));
}

/** "A–B" for display. */
export function linkName(link: Link): string {
    return `${link.from}–${link.to}`;
}
