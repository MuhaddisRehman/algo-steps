import { Fragment, useEffect, useMemo, useRef, useState } from "react";

import type { CourseLesson } from "../lessons";

import { navigate } from "../lib/use-hash-route";
import { useLanguage } from "../lib/use-language";
import { COURSE, TOTAL_STEPS } from "../lessons";
import { CHAPTERS } from "../lessons/catalogue";
import { FileIcon, SearchIcon } from "./icons";

type FinderProps = { recent: string[]; onClose: () => void };

type Group = { title: string; lessons: CourseLesson[] };

function Highlight({ text, needle }: { text: string; needle: string }) {
    if (!needle) return <>{text}</>;
    const start = text.toLowerCase().indexOf(needle);
    if (start < 0) return <>{text}</>;
    return (
        <>
            {text.slice(0, start)}
            <mark>{text.slice(start, start + needle.length)}</mark>
            {text.slice(start + needle.length)}
        </>
    );
}

/** The Ctrl+K lesson finder. */
export function Finder({ recent, onClose }: FinderProps) {
    const { t } = useLanguage();
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const list = useRef<HTMLDivElement>(null);
    const needle = query.trim().toLowerCase();

    const groups = useMemo<Group[]>(() => {
        if (needle) {
            const hits = COURSE.filter(lesson =>
                `${lesson.title} ${lesson.subtitle} ${lesson.chapter.title}`
                    .toLowerCase()
                    .includes(needle)
            );
            return hits.length > 0 ? [{ title: t("results"), lessons: hits }] : [];
        }
        const recentLessons = recent
            .map(id => COURSE.find(lesson => lesson.id === id))
            .filter((lesson): lesson is CourseLesson => Boolean(lesson));
        const byChapter = CHAPTERS.map(chapter => ({
            title: `${chapter.number} · ${chapter.title}`,
            lessons: COURSE.filter(lesson => lesson.chapterId === chapter.id),
        }));
        return recentLessons.length > 0
            ? [{ title: t("recent"), lessons: recentLessons }, ...byChapter]
            : byChapter;
    }, [needle, recent, t]);

    const flat = groups.flatMap(group => group.lessons);
    const safeActive = Math.min(active, Math.max(flat.length - 1, 0));

    const open = (lesson: CourseLesson | undefined) => {
        if (!lesson) return;
        navigate(`${lesson.id}/1`);
        onClose();
    };

    useEffect(() => {
        list.current
            ?.querySelector<HTMLElement>(`[data-index="${safeActive}"]`)
            ?.scrollIntoView({ block: "nearest" });
    }, [safeActive]);

    let rowIndex = -1;

    return (
        <div className="finder-backdrop" onPointerDown={onClose}>
            <div
                className="finder pop-in"
                role="dialog"
                aria-modal="true"
                aria-label={t("searchPlaceholder")}
                onPointerDown={event => event.stopPropagation()}
            >
                <label className="finder-input">
                    <SearchIcon size={17} />
                    <input
                        autoFocus
                        value={query}
                        placeholder={t("searchPlaceholder")}
                        onChange={event => {
                            setQuery(event.target.value);
                            setActive(0);
                        }}
                        onKeyDown={event => {
                            if (event.key === "ArrowDown") {
                                event.preventDefault();
                                setActive(Math.min(safeActive + 1, flat.length - 1));
                            }
                            if (event.key === "ArrowUp") {
                                event.preventDefault();
                                setActive(Math.max(safeActive - 1, 0));
                            }
                            if (event.key === "Enter") open(flat[safeActive]);
                            if (event.key === "Escape") onClose();
                        }}
                    />
                    <kbd>Esc</kbd>
                </label>
                <div className="finder-list" ref={list}>
                    {groups.length === 0 ? <p className="finder-empty">{t("noResults")}</p> : null}
                    {groups.map(group => (
                        <Fragment key={group.title}>
                            <div className="finder-group">{group.title}</div>
                            {group.lessons.map(lesson => {
                                rowIndex += 1;
                                const index = rowIndex;
                                return (
                                    <button
                                        key={`${group.title}-${lesson.id}`}
                                        data-index={index}
                                        className={`finder-row${index === safeActive ? " is-active" : ""}${lesson.module ? "" : " is-soon"}`}
                                        onPointerMove={() => setActive(index)}
                                        onClick={() => open(lesson)}
                                    >
                                        <FileIcon size={15} />
                                        <span className="finder-text">
                                            <b>
                                                <Highlight text={lesson.title} needle={needle} />
                                            </b>
                                            <small>
                                                <Highlight text={lesson.subtitle} needle={needle} />
                                            </small>
                                        </span>
                                        <span className="finder-meta">
                                            {lesson.module
                                                ? t("stepsCount", { count: lesson.stepCount })
                                                : t("soon")}
                                        </span>
                                    </button>
                                );
                            })}
                        </Fragment>
                    ))}
                </div>
                <div className="finder-foot">
                    <span>
                        <kbd>↑</kbd>
                        <kbd>↓</kbd> {t("move")}
                        <kbd>↵</kbd> {t("open")}
                        <kbd>Esc</kbd> {t("close")}
                    </span>
                    <span>
                        {t("lessonsCount", { count: COURSE.length })} ·{" "}
                        {t("stepsCount", { count: TOTAL_STEPS })}
                    </span>
                </div>
            </div>
        </div>
    );
}
