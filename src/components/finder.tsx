import { Fragment, useEffect, useMemo, useRef, useState } from "react";

import type { CourseLesson } from "../lessons";
import type { AnyLesson } from "../lessons/types";
import type { RecentLesson } from "../lib/use-recent-lessons";

import { navigate } from "../lib/use-hash-route";
import { useLanguage } from "../lib/use-language";
import { useLoadedLessons } from "../lib/use-loaded-lessons";
import { COURSE, TOTAL_STEPS } from "../lessons";
import { CHAPTERS } from "../lessons/catalogue";
import { FileIcon, CheckIcon, SearchIcon } from "./icons";

type FinderProps = {
    recent: RecentLesson[];
    currentLessonId: string;
    completed: string[];
    onClose: () => void;
};

type Row = {
    lesson: CourseLesson;
    /** Step to open, starting at 0. */
    step: number;
    /** Second line; defaults to the lesson subtitle. */
    sub?: string;
    showChapter: boolean;
};

type Group = { title: string; aside: string; rows: Row[] };

const MAX_RECENT = 3;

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

/** Title hits first, then subtitle hits, then lessons where only a step title matches. */
function search(needle: string, stepLabel: string, modules: Map<string, AnyLesson>): Row[] {
    const scored = COURSE.flatMap(lesson => {
        const titleAt = lesson.title.toLowerCase().indexOf(needle);
        if (titleAt >= 0) return [{ score: titleAt, row: { lesson, step: 0, showChapter: true } }];
        if (lesson.subtitle.toLowerCase().includes(needle))
            return [{ score: 100, row: { lesson, step: 0, showChapter: true } }];
        const steps = modules.get(lesson.id)?.steps ?? [];
        const stepIndex = steps.findIndex(step => step.title.toLowerCase().includes(needle));
        if (stepIndex < 0) return [];
        const sub = `${stepLabel} ${stepIndex + 1}: ${steps[stepIndex].title}`;
        return [{ score: 200, row: { lesson, step: stepIndex, sub, showChapter: true } }];
    });
    return scored.sort((left, right) => left.score - right.score).map(item => item.row);
}

/** The Ctrl+K lesson finder. */
export function Finder({ recent, currentLessonId, completed, onClose }: FinderProps) {
    const { t } = useLanguage();
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const list = useRef<HTMLUListElement>(null);
    const needle = query.trim().toLowerCase();
    // step titles live in the lesson modules: search them once these have loaded
    const modules = useLoadedLessons();

    const groups = useMemo<Group[]>(() => {
        if (needle) {
            const rows = search(needle, t("stepShort"), modules);
            return rows.length > 0 ? [{ title: t("results"), aside: `${rows.length}`, rows }] : [];
        }
        const recentRows = recent
            .filter(item => item.lessonId !== currentLessonId)
            .slice(0, MAX_RECENT)
            .flatMap(item => {
                const lesson = COURSE.find(entry => entry.id === item.lessonId);
                const step = lesson ? modules.get(lesson.id)?.steps[item.step] : undefined;
                if (!lesson || !step) return [];
                const sub = t("continueAt", { index: item.step + 1, title: step.title });
                return [{ lesson, step: item.step, sub, showChapter: true }];
            });
        const byChapter = CHAPTERS.map(chapter => {
            const lessons = COURSE.filter(lesson => lesson.chapterId === chapter.id);
            const done = lessons.filter(lesson => completed.includes(lesson.id)).length;
            return {
                title: `${chapter.number} · ${chapter.title}`,
                aside: t("chapterDone", { done, total: lessons.length }),
                rows: lessons.map(lesson => ({ lesson, step: 0, showChapter: false })),
            };
        });
        return recentRows.length > 0
            ? [
                  { title: t("recent"), aside: `${recentRows.length}`, rows: recentRows },
                  ...byChapter,
              ]
            : byChapter;
    }, [needle, recent, currentLessonId, completed, t, modules]);

    const flat = groups.flatMap(group => group.rows);
    const safeActive = Math.min(active, Math.max(flat.length - 1, 0));

    const open = (row: Row | undefined) => {
        if (!row) return;
        navigate(`${row.lesson.id}/${row.step + 1}`);
        onClose();
    };

    useEffect(() => {
        list.current
            ?.querySelector<HTMLElement>(`[data-index="${safeActive}"]`)
            ?.scrollIntoView({ block: "nearest" });
    }, [safeActive]);

    let rowIndex = -1;

    return (
        <div className="finder" onPointerDown={onClose}>
            <div
                className="finder-panel"
                role="dialog"
                aria-modal="true"
                aria-label={t("searchPlaceholder")}
                onPointerDown={event => event.stopPropagation()}
            >
                <label className="finder-field">
                    <SearchIcon strokeWidth={2.1} />
                    <input
                        autoFocus
                        type="search"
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
                    <kbd>esc</kbd>
                </label>
                {groups.length === 0 ? (
                    <div className="finder-empty">
                        <b>{t("noResults")}</b>
                    </div>
                ) : (
                    <ul className="finder-list" ref={list}>
                        {groups.map(group => (
                            <Fragment key={group.title}>
                                <li className="finder-section">
                                    <span>{group.title}</span>
                                    <span>{group.aside}</span>
                                </li>
                                {group.rows.map(row => {
                                    rowIndex += 1;
                                    const index = rowIndex;
                                    const { lesson } = row;
                                    const isDone = completed.includes(lesson.id);
                                    return (
                                        <li key={`${group.title}-${lesson.id}`}>
                                            <a
                                                href={`#/${lesson.id}/${row.step + 1}`}
                                                data-index={index}
                                                className={`finder-row${index === safeActive ? " is-selected" : ""}${lesson.isBuilt ? "" : " is-soon"}`}
                                                onPointerMove={() => setActive(index)}
                                                onClick={event => {
                                                    event.preventDefault();
                                                    open(row);
                                                }}
                                            >
                                                <span
                                                    className={`finder-tile${isDone ? " is-done" : ""}`}
                                                >
                                                    <FileIcon strokeWidth={1.8} />
                                                </span>
                                                <span className="finder-text">
                                                    <span className="finder-title">
                                                        <b>
                                                            <Highlight
                                                                text={lesson.title}
                                                                needle={needle}
                                                            />
                                                        </b>
                                                        {row.showChapter ? (
                                                            <small>
                                                                {lesson.chapter.number} ·{" "}
                                                                {lesson.chapter.title}
                                                            </small>
                                                        ) : null}
                                                    </span>
                                                    <span className="finder-sub">
                                                        <Highlight
                                                            text={row.sub ?? lesson.subtitle}
                                                            needle={needle}
                                                        />
                                                    </span>
                                                </span>
                                                {isDone ? (
                                                    <span className="finder-done">
                                                        <CheckIcon strokeWidth={3.2} />
                                                    </span>
                                                ) : null}
                                                <span className="finder-meta">
                                                    {lesson.isBuilt
                                                        ? t("stepsCount", {
                                                              count: lesson.stepCount,
                                                          })
                                                        : t("soon")}
                                                </span>
                                                <kbd className="finder-enter">↵</kbd>
                                            </a>
                                        </li>
                                    );
                                })}
                            </Fragment>
                        ))}
                    </ul>
                )}
                <footer className="finder-foot">
                    <span>
                        <kbd>↑</kbd>
                        <kbd>↓</kbd>
                        {t("move")}
                    </span>
                    <span>
                        <kbd>↵</kbd>
                        {t("open")}
                    </span>
                    <span>
                        <kbd>esc</kbd>
                        {t("close")}
                    </span>
                    <span className="finder-count">
                        {t("lessonsCount", { count: COURSE.length })} ·{" "}
                        {t("stepsCount", { count: TOTAL_STEPS })}
                    </span>
                </footer>
            </div>
        </div>
    );
}
