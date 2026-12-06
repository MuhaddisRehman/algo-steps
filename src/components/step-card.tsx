import type { ReactNode } from "react";

import type { StepKind, StepNote } from "../lessons/types";

type StepCardProps = {
    index: number;
    total: number;
    kind: StepKind;
    title: string;
    note?: StepNote;
    nextLabel?: string;
    direction: "left" | "right";
    onBack: () => void;
    onNext: () => void;
    children: ReactNode;
};

const KIND_LABEL: Record<StepKind, string> = {
    concept: "Concept",
    action: "Step",
    result: "Result",
    lab: "Try it",
    quiz: "Quiz",
};

export function StepCard({
    index,
    total,
    kind,
    title,
    note,
    nextLabel,
    direction,
    onBack,
    onNext,
    children,
}: StepCardProps) {
    return (
        <section className="card fresh" aria-live="polite">
            <div className="step-counter">
                <span>
                    Step{" "}
                    <b key={index} className="tick">
                        {index + 1}
                    </b>{" "}
                    / {total}
                </span>
                <span className={`kind kind-${kind}`}>{KIND_LABEL[kind]}</span>
            </div>
            <div key={index} className={`step-page from-${direction}`}>
                <h2 className="step-title">{title}</h2>
                {children}
                {note ? (
                    <div className={`note${note.tone === "warn" ? " note-warn" : ""}`}>
                        <div>
                            <strong>{note.label}</strong>
                            {note.text}
                        </div>
                    </div>
                ) : null}
            </div>
            <div className="step-nav">
                <button className="button" onClick={onBack} disabled={index === 0}>
                    ← Back
                </button>
                {nextLabel ? (
                    <button className="button button-primary" onClick={onNext}>
                        <span>Next: {nextLabel}</span>
                        <span>→</span>
                    </button>
                ) : null}
            </div>
        </section>
    );
}
