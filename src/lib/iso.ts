/** Isometric projection helpers. World units are blocks; 1 unit = UNIT pixels. */

export const UNIT = 40;
const COS_30 = Math.cos(Math.PI / 6);
const SIN_30 = 0.5;

export type Point = [number, number];
export type WorldPoint = [number, number, number];

export function project(x: number, y: number, z: number): Point {
    return [(x - y) * COS_30 * UNIT, (x + y) * SIN_30 * UNIT - z * UNIT];
}

export function toPoints(points: Point[]): string {
    return points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
}

/** SVG matrix that lays text flat on a face of a block. */
export const FACE_MATRIX = {
    left: [COS_30, SIN_30, 0, 1],
    right: [COS_30, -SIN_30, 0, 1],
    top: [COS_30, SIN_30, -COS_30, SIN_30],
} as const;

export type Face = keyof typeof FACE_MATRIX;

export function faceTransform(face: Face, at: Point): string {
    const [a, b, c, d] = FACE_MATRIX[face];
    return `matrix(${a} ${b} ${c} ${d} ${at[0].toFixed(1)} ${at[1].toFixed(1)})`;
}
