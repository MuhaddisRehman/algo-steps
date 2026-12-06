import type { Key, ReactNode } from "react";

/** live: still in play, hot: being looked at, good: done or kept, dead: ruled out. */
export type CellState = "live" | "hot" | "good" | "dead";

export type Cell = {
    label: ReactNode;
    /** Defaults to the cell's position. */
    key?: Key;
    /** One state, several (falsy entries are skipped), or none for a plain cell. */
    state?: CellState | (CellState | false | null | undefined)[] | null;
};

type CellRowProps = {
    cells: Cell[];
    /** Shown as a dead cell when there are no cells, such as "empty". */
    emptyLabel?: string;
    /** A dead cell after the others, such as the "null" at the end of a list. */
    endLabel?: string;
    label?: string;
};

function classFor(state: Cell["state"]): string {
    const states = Array.isArray(state) ? state : [state];
    return ["cell", ...states.filter(Boolean).map(item => `is-${item}`)].join(" ");
}

/** A row of value cells in a side panel, such as the search space or a stack. */
export function CellRow({ cells, emptyLabel, endLabel, label }: CellRowProps) {
    return (
        <div className="cells" aria-label={label}>
            {cells.length === 0 && emptyLabel ? (
                <span className="cell is-dead">{emptyLabel}</span>
            ) : null}
            {cells.map((cell, index) => (
                <span key={cell.key ?? index} className={classFor(cell.state)}>
                    {cell.label}
                </span>
            ))}
            {endLabel ? <span className="cell is-dead">{endLabel}</span> : null}
        </div>
    );
}
