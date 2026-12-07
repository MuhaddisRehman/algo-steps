import type { ReactNode } from "react";
import type { BlockTone } from "./block";

import { Block } from "./block";
import { Shelf } from "./shelf";
import { slotX } from "./layout";
import { SHELF } from "./shelf-geometry";

export type RowCell = {
    label: ReactNode;
    tone?: BlockTone;
    /** Raise the block above the shelf, for the one being moved or looked at. */
    isLifted?: boolean;
    /** Push the block back off the shelf, for values ruled out. */
    isOut?: boolean;
    /** Block height. Bar-chart style rows (sorting) pass a height per value. */
    h?: number;
    /** Stable key so a value keeps its block when it moves to another slot. */
    key?: string | number;
};

type BlockRowProps = {
    cells: RowCell[];
    gap?: number;
    /** Slots marked by a strip on the shelf, or null for none. */
    range?: [number, number] | null;
    showIndexes?: boolean;
    /** Leave the shelf out, for rows that float or sit on the floor. */
    hasShelf?: boolean;
    /** Slot count for the shelf when it should be longer than the cells, such as spare capacity. */
    slots?: number;
};

/** A row of value blocks on a shelf: arrays, strings, windows and sorting passes. */
export function BlockRow({
    cells,
    gap = 1.2,
    range = null,
    showIndexes = true,
    hasShelf = true,
    slots,
}: BlockRowProps) {
    const base = hasShelf ? SHELF.height : 0;
    return (
        <g>
            {hasShelf ? (
                <Shelf
                    count={Math.max(slots ?? cells.length, 1)}
                    gap={gap}
                    range={range}
                    showIndexes={showIndexes}
                />
            ) : null}
            {cells.map((cell, index) => {
                let z = base;
                if (cell.isLifted) z += 0.9;
                if (cell.isOut) z += 1;
                return (
                    <Block
                        key={cell.key ?? index}
                        x={slotX(index, gap)}
                        y={cell.isOut ? -0.5 : 0}
                        z={z}
                        h={cell.h ?? 1}
                        label={cell.label}
                        tone={cell.tone ?? (cell.isOut ? "faded" : "plain")}
                        enterDelay={index * 45}
                    />
                );
            })}
        </g>
    );
}
