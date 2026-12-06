import type { CSSProperties } from "react";

import { useLanguage } from "../lib/use-language";

type StepTimelineProps = {
    labels: string[];
    current: number;
    onSelect: (index: number) => void;
};

export function StepTimeline({ labels, current, onSelect }: StepTimelineProps) {
    const { t } = useLanguage();
    const fill = labels.length > 1 ? (current / (labels.length - 1)) * 100 : 0;

    return (
        <nav className="timeline fresh" aria-label={t("inThisLesson")}>
            <div className="timeline-head">
                <span>{t("inThisLesson")}</span>
                <span>
                    <kbd>←</kbd> <kbd>→</kbd> {t("toStep")} ·{" "}
                    {t("stepOf", { index: current + 1, total: labels.length })}
                </span>
            </div>
            <div className="timeline-steps" style={{ "--columns": labels.length } as CSSProperties}>
                <div className="timeline-rail" aria-hidden="true">
                    <div className="timeline-rail-fill" style={{ width: `${fill}%` }} />
                </div>
                {labels.map((label, index) => (
                    <button
                        key={index}
                        className={`timeline-step${index < current ? " is-seen" : ""}`}
                        aria-current={index === current ? "step" : undefined}
                        onClick={() => onSelect(index)}
                    >
                        <span className="timeline-dot">{index + 1}</span>
                        <span className="timeline-label">{label}</span>
                    </button>
                ))}
            </div>
        </nav>
    );
}
