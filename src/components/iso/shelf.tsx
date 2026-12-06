import { Block } from "./block";
import { FloorText } from "./floor-text";

export const SHELF = { back: -0.55, front: 1.95, height: 0.5, margin: 0.5 };

type ShelfProps = {
    count: number;
    gap: number;
    /** Highlighted index range [from, to] drawn as a strip on the shelf, or null for none. */
    range?: [number, number] | null;
    showIndexes?: boolean;
};

/** A long platform that a row of blocks sits on, with indexes printed on its front edge. */
export function Shelf({ count, gap, range = null, showIndexes = true }: ShelfProps) {
    const x = -SHELF.margin;
    const w = (count - 1) * gap + 1 + SHELF.margin * 2;
    const stripY = 1.25;
    const stripDepth = 0.32;
    return (
        <g>
            <Block
                x={x}
                y={SHELF.back}
                w={w}
                d={SHELF.front - SHELF.back}
                h={SHELF.height}
                isStatic
            />
            <Block
                x={-0.1}
                y={stripY}
                z={SHELF.height}
                w={(count - 1) * gap + 1.2}
                d={stripDepth}
                h={0.02}
                tone="strip"
                opacity={0.18}
                isStatic
            />
            {range ? (
                <Block
                    x={range[0] * gap - 0.1}
                    y={stripY}
                    z={SHELF.height}
                    w={Math.max(0.2, (range[1] - range[0]) * gap + 1.2)}
                    d={stripDepth}
                    h={0.02}
                    tone="strip"
                    isStatic
                />
            ) : null}
            {showIndexes
                ? Array.from({ length: count }, (_, index) => (
                      <FloorText
                          key={index}
                          at={[index * gap + 0.5, SHELF.front, SHELF.height / 2]}
                          text={String(index)}
                          face="left"
                          size={13}
                          tone="light"
                      />
                  ))
                : null}
        </g>
    );
}
