import type { Key, ReactNode } from "react";

type StatRowProps = {
    label: ReactNode;
    /** Small grey text after the label. */
    hint?: ReactNode;
    value: ReactNode;
    isActive?: boolean;
    /** Replays the tick animation on the value whenever this changes. */
    tickOn?: Key;
};

/** A side-panel row: a label on the left and a value chip on the right. */
export function StatRow({ label, hint, value, isActive = false, tickOn }: StatRowProps) {
    return (
        <div className={`stat-row${isActive ? " is-active" : ""}`}>
            <span>
                {label}
                {hint !== undefined ? <small>{hint}</small> : null}
            </span>
            <span key={tickOn} className={tickOn === undefined ? "stat-value" : "stat-value tick"}>
                {value}
            </span>
        </div>
    );
}
