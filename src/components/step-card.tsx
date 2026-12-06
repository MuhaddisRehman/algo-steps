import type { ReactNode } from "react";
import type { MessageKey } from "../lib/i18n";
import type { NoteTone, StepKind, StepNote } from "../lessons/types";

import { useLanguage } from "../lib/use-language";
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, BoltIcon, BulbIcon, InfoIcon } from "./icons";

type StepCardProps = {
    index: number;
    total: number;
    kind: StepKind;
    title: string;
    note?: StepNote;
    nextLabel?: string;
    isNextLesson: boolean;
    direction: "left" | "right";
    onBack: () => void;
    onNext: () => void;
    children: ReactNode;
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
    notice: <InfoIcon size={15} />,
    warn: <AlertIcon size={15} />,
    scale: <BoltIcon size={15} />,
    idea: <BulbIcon size={15} />,
};

export function StepCard({
    index,
    total,
    kind,
    title,
    note,
    nextLabel,
    isNextLesson,
    direction,
    onBack,
    onNext,
    children,
}: StepCardProps) {
    const { t } = useLanguage();
    const tone = note?.tone ?? "notice";

    return (
        <section className="card step-card fresh" aria-live="polite">
            <div className="step-counter">
                <span>
                    {t("stepShort")}{" "}
                    <b key={index} className="tick">
                        {index + 1}
                    </b>{" "}
                    / {total}
                </span>
                <span key={kind} className={`kind kind-${kind}`}>
                    {t(KIND_KEY[kind])}
                </span>
            </div>
            <div key={index} className={`step-page from-${direction}`}>
                <h2 className="step-title">{title}</h2>
                {children}
                {note ? (
                    <div className={`note note-${tone}`}>
                        <span className="note-icon">{NOTE_ICON[tone]}</span>
                        <div>
                            <strong>{note.label}</strong>
                            {note.text}
                        </div>
                    </div>
                ) : null}
            </div>
            <div className="step-nav">
                <button className="button" onClick={onBack} disabled={index === 0}>
                    <ArrowLeftIcon size={14} />
                    {t("back")}
                </button>
                {nextLabel ? (
                    <button className="button button-primary" onClick={onNext} title={nextLabel}>
                        <span className="button-text">
                            {isNextLesson
                                ? t("nextLesson", { title: nextLabel })
                                : t("next", { title: nextLabel })}
                        </span>
                        <ArrowRightIcon size={14} />
                    </button>
                ) : null}
            </div>
        </section>
    );
}
