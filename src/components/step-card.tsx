import type { ReactNode } from "react";
import type { MessageKey } from "../lib/i18n";
import type { NoteTone, StepKind, StepNote } from "../lessons/types";

import { useEffect, useRef, useState } from "react";

import { useLanguage } from "../lib/use-language";
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, BoltIcon, BulbIcon, InfoIcon } from "./icons";

export type StepPage = { title: string; body: ReactNode; note?: StepNote };

type StepCardProps = {
    index: number;
    kind: StepKind;
    /** Replaces the kind's name in the badge when set. */
    badge?: string;
    /** Every step of the lesson. All are laid out in one grid cell, so the card keeps the
     * tallest step's height and nothing below it moves. */
    pages: StepPage[];
    nextLabel?: string;
    isNextLesson: boolean;
    onBack: () => void;
    onNext: () => void;
};

const KIND_KEY: Record<StepKind, MessageKey> = {
    concept: "kindConcept",
    problem: "kindProblem",
    step: "kindStep",
    result: "kindResult",
    cost: "kindCost",
    idea: "kindIdea",
    warning: "kindWarning",
};

const NOTE_ICON: Record<NoteTone, ReactNode> = {
    notice: <InfoIcon strokeWidth={2} />,
    warn: <AlertIcon strokeWidth={2} />,
    scale: <BoltIcon strokeWidth={2} />,
    idea: <BulbIcon strokeWidth={2} />,
};

const LEAVE_MS = 160;

export function StepCard({
    index,
    kind,
    badge,
    pages,
    nextLabel,
    isNextLesson,
    onBack,
    onNext,
}: StepCardProps) {
    const { t } = useLanguage();
    const previous = useRef(index);
    const [leaving, setLeaving] = useState<{ index: number; direction: "left" | "right" }>();

    // the old page slides out one way while the new one slides in from the other side
    useEffect(() => {
        if (previous.current === index) return undefined;
        setLeaving({
            index: previous.current,
            direction: index > previous.current ? "left" : "right",
        });
        previous.current = index;
        const timer = window.setTimeout(() => setLeaving(undefined), LEAVE_MS);
        return () => window.clearTimeout(timer);
    }, [index]);

    const enterFrom = leaving?.direction === "right" ? "left" : "right";

    return (
        <section className="card step-card fresh" aria-live="polite">
            <header className="step-card-head">
                <span className="eyebrow">
                    {t("stepShort")}{" "}
                    <b key={index} className="step-card-at tick">
                        {index + 1}
                    </b>{" "}
                    / {pages.length}
                </span>
                <span key={`${index}-${kind}`} className="chip chip-tag tick">
                    {badge ?? t(KIND_KEY[kind])}
                </span>
            </header>
            <div className="step-card-pages">
                {pages.map((page, pageIndex) => {
                    let className = "step-card-page";
                    if (pageIndex === index) {
                        className += " is-current";
                        if (leaving) className += ` from-${enterFrom}`;
                    } else if (leaving && pageIndex === leaving.index) {
                        className += ` is-leaving to-${leaving.direction}`;
                    }
                    const tone = page.note?.tone ?? "notice";
                    return (
                        <article
                            key={pageIndex}
                            className={className}
                            aria-hidden={pageIndex !== index}
                        >
                            <h2 className="step-card-title">{page.title}</h2>
                            <div className="step-card-body">{page.body}</div>
                            {page.note ? (
                                <aside className={`note note-${tone}`}>
                                    <span className="note-icon">{NOTE_ICON[tone]}</span>
                                    <div>
                                        <h3 className="eyebrow">{page.note.label}</h3>
                                        <p>{page.note.text}</p>
                                    </div>
                                </aside>
                            ) : null}
                        </article>
                    );
                })}
            </div>
            <footer className="step-card-nav">
                <button className="btn" onClick={onBack} disabled={index === 0}>
                    <ArrowLeftIcon strokeWidth={2.2} />
                    <span>{t("back")}</span>
                </button>
                {nextLabel ? (
                    <button className="btn btn-primary" onClick={onNext} title={nextLabel}>
                        <span>
                            {isNextLesson
                                ? t("nextLesson", { title: nextLabel })
                                : t("next", { title: nextLabel })}
                        </span>
                        <ArrowRightIcon strokeWidth={2.2} />
                    </button>
                ) : null}
            </footer>
        </section>
    );
}
