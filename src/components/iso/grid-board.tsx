import type { ReactNode } from "react";
import type { BlockTone } from "./block";

import { Block } from "./block";
import { cellAt } from "./layout";
import { FloorText } from "./floor-text";

export type BoardCell = {
    label?: ReactNode;
    tone?: BlockTone;
    /** Block height; a thin tile when left out. */
    h?: number;
    z?: number;
};

type GridBoardProps = {
    rows: number;
    columns: number;
    /** Look of the cell at (row, column). Return null to leave the square empty. */
    cell: (row: number, column: number) => BoardCell | null;
    gap?: number;
    size?: number;
    /** Labels painted on the floor above each column, such as characters of a word. */
    columnLabels?: string[];
    /** Labels painted on the floor left of each row. */
    rowLabels?: string[];
};

/**
 * A grid of blocks on the floor: DP tables, matrices, boards and mazes. Cells are drawn back to
 * front so taller blocks cover the ones behind them.
 */
export function GridBoard({
    rows,
    columns,
    cell,
    gap = 1.15,
    size = 1,
    columnLabels,
    rowLabels,
}: GridBoardProps) {
    const squares: [number, number][] = [];
    for (let row = 0; row < rows; row += 1)
        for (let column = 0; column < columns; column += 1) squares.push([row, column]);
    squares.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));

    return (
        <g>
            {columnLabels?.map((text, column) => (
                <FloorText
                    key={`column-${column}`}
                    at={[column * gap + size / 2, -0.55, 0]}
                    text={text}
                />
            ))}
            {rowLabels?.map((text, row) => (
                <FloorText key={`row-${row}`} at={[-0.55, row * gap + size / 2, 0]} text={text} />
            ))}
            {squares.map(([row, column]) => {
                const look = cell(row, column);
                if (!look) return null;
                const [x, y] = cellAt(row, column, gap);
                return (
                    <Block
                        key={`${row}-${column}`}
                        x={x}
                        y={y}
                        z={look.z ?? 0}
                        w={size}
                        d={size}
                        h={look.h ?? 0.2}
                        label={look.label}
                        labelSize={16}
                        tone={look.tone ?? "plain"}
                        isStatic={look.h === undefined}
                    />
                );
            })}
        </g>
    );
}
