/** Isometric projection helpers. World units are blocks; 1 unit = UNIT pixels. */

export const UNIT = 40;
const COS_30 = Math.cos(Math.PI / 6);
const SIN_30 = 0.5;

export type Point = [number, number];
export type WorldPoint = [number, number, number];

/** A world-space box: position of its back-bottom corner plus its size. */
export type Box = { x: number; y: number; z: number; w: number; d: number; h: number };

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

/** viewBox string that fits every box (plus padding in pixels). */
export function viewFor(boxes: Box[], padding = 40, extraTop = 0): string {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const box of boxes) {
        for (const dx of [0, box.w]) {
            for (const dy of [0, box.d]) {
                for (const dz of [0, box.h]) {
                    const [px, py] = project(box.x + dx, box.y + dy, box.z + dz);
                    minX = Math.min(minX, px);
                    maxX = Math.max(maxX, px);
                    minY = Math.min(minY, py);
                    maxY = Math.max(maxY, py);
                }
            }
        }
    }
    const top = minY - padding - extraTop;
    return `${(minX - padding).toFixed(0)} ${top.toFixed(0)} ${(maxX - minX + padding * 2).toFixed(0)} ${(maxY - top + padding).toFixed(0)}`;
}
