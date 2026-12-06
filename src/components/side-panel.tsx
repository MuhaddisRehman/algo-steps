import type { ReactNode } from "react";

import { ListIcon } from "./icons";

type SidePanelProps = {
    title: string;
    badge?: string;
    icon?: ReactNode;
    isHighlighted?: boolean;
    children: ReactNode;
};

/** One card in the right-hand rail. */
export function SidePanel({ title, badge, icon, isHighlighted = false, children }: SidePanelProps) {
    return (
        <section className={`card fresh${isHighlighted ? " is-highlighted" : ""}`}>
            <h2>
                <span className="card-title">
                    {icon ?? <ListIcon size={15} />}
                    {title}
                </span>
                {badge ? (
                    <span key={badge} className="card-badge">
                        {badge}
                    </span>
                ) : null}
            </h2>
            {children}
        </section>
    );
}
