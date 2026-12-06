import type { ReactNode } from "react";

type SidePanelProps = {
    title: string;
    badge?: string;
    isHighlighted?: boolean;
    children: ReactNode;
};

/** One card in the right-hand rail. It gets a coral ring on the step it explains. */
export function SidePanel({ title, badge, isHighlighted = false, children }: SidePanelProps) {
    return (
        <section className={`card side-card fresh${isHighlighted ? " is-highlighted" : ""}`}>
            <header className="side-card-head">
                <h2 className="card-title">{title}</h2>
                {badge ? (
                    <span key={badge} className="chip chip-tag tick">
                        {badge}
                    </span>
                ) : null}
            </header>
            {children}
        </section>
    );
}
