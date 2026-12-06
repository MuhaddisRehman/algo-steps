import { useEffect, useRef, useState } from "react";

import { useLanguage } from "../lib/use-language";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

type StepTimelineProps = {
    labels: string[];
    current: number;
    onSelect: (index: number) => void;
};

/** Numbered dots along a line; the line fills coral up to the current step. */
export function StepTimeline({ labels, current, onSelect }: StepTimelineProps) {
    const { t } = useLanguage();
    const rail = useRef<HTMLOListElement>(null);
    const [overflow, setOverflow] = useState({ hasEarlier: false, hasLater: false });

    const measure = () => {
        const element = rail.current;
        if (!element) return;
        const hasEarlier = element.scrollLeft > 2;
        const hasLater = element.scrollLeft + element.clientWidth < element.scrollWidth - 2;
        setOverflow(previous =>
            previous.hasEarlier === hasEarlier && previous.hasLater === hasLater
                ? previous
                : { hasEarlier, hasLater }
        );
    };

    useEffect(() => {
        measure();
        const observer = new ResizeObserver(measure);
        if (rail.current) observer.observe(rail.current);
        return () => observer.disconnect();
    }, [labels.length]);

    // keep the current step in view when the rail scrolls
    useEffect(() => {
        rail.current
            ?.querySelector<HTMLElement>(`[data-step="${current}"]`)
            ?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    }, [current]);

    const scrollBy = (direction: number) =>
        rail.current?.scrollBy({
            left: direction * rail.current.clientWidth * 0.7,
            behavior: "smooth",
        });
    const isScrollable = overflow.hasEarlier || overflow.hasLater;

    let railClass = "steps-rail";
    if (overflow.hasEarlier) railClass += " has-earlier";
    if (overflow.hasLater) railClass += " has-later";

    return (
        <section className="panel steps fresh" aria-label={t("inThisLesson")}>
            <header className="steps-head">
                <h2 className="eyebrow">{t("inThisLesson")}</h2>
                <span className="steps-keys" aria-hidden="true">
                    <kbd>←</kbd>
                    <kbd>→</kbd>
                    {t("toStep")}
                </span>
                <span>{t("stepOf", { index: current + 1, total: labels.length })}</span>
            </header>
            <div className="steps-track">
                <button
                    className="steps-arrow"
                    aria-label="Show earlier steps"
                    hidden={!isScrollable}
                    disabled={!overflow.hasEarlier}
                    onClick={() => scrollBy(-1)}
                >
                    <ChevronLeftIcon strokeWidth={2.2} />
                </button>
                <ol className={railClass} ref={rail} onScroll={measure}>
                    {labels.map((label, index) => {
                        let className = "steps-item";
                        if (index < current) className += " is-done";
                        if (index === current) className += " is-active";
                        return (
                            <li
                                key={index}
                                className={className}
                                aria-current={index === current ? "step" : undefined}
                            >
                                <button data-step={index} onClick={() => onSelect(index)}>
                                    <span className="steps-number">{index + 1}</span>
                                    <span className="steps-label" data-label={label}>
                                        {label}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ol>
                <button
                    className="steps-arrow"
                    aria-label="Show later steps"
                    hidden={!isScrollable}
                    disabled={!overflow.hasLater}
                    onClick={() => scrollBy(1)}
                >
                    <ChevronRightIcon strokeWidth={2.2} />
                </button>
            </div>
        </section>
    );
}
