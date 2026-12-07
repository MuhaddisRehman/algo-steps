import { useState } from "react";

import { COURSE } from "../lessons";
import { useLanguage } from "../lib/use-language";
import { CHAPTERS } from "../lessons/catalogue";
import { FileIcon, FolderIcon, ChevronRightIcon } from "./icons";

type CourseSidebarProps = { currentLessonId: string; completed: string[] };

export function CourseSidebar({ currentLessonId, completed }: CourseSidebarProps) {
    const { t } = useLanguage();
    const currentChapter = COURSE.find(lesson => lesson.id === currentLessonId)?.chapterId;
    const [openChapters, setOpenChapters] = useState<string[]>(() =>
        currentChapter ? [currentChapter] : []
    );
    const toggle = (chapterId: string) =>
        setOpenChapters(previous =>
            previous.includes(chapterId)
                ? previous.filter(id => id !== chapterId)
                : [...previous, chapterId]
        );
    const doneCount = COURSE.filter(lesson => completed.includes(lesson.id)).length;

    return (
        <aside className="sidebar" aria-label={t("course")}>
            <header className="sidebar-head">
                <FolderIcon className="sidebar-icon" />
                <h2>{t("course")}</h2>
                <span>{t("lessonsCount", { count: COURSE.length })}</span>
            </header>
            <ul className="tree">
                {CHAPTERS.map(chapter => {
                    const lessons = COURSE.filter(lesson => lesson.chapterId === chapter.id);
                    const chapterDone = lessons.filter(lesson =>
                        completed.includes(lesson.id)
                    ).length;
                    const isOpen = openChapters.includes(chapter.id);
                    const isCurrent = chapter.id === currentChapter;
                    let className = "tree-chapter";
                    if (isOpen) className += " is-open";
                    if (isCurrent) className += " is-current";
                    return (
                        <li key={chapter.id} className={className}>
                            <button
                                className="tree-row"
                                aria-expanded={isOpen}
                                onClick={() => toggle(chapter.id)}
                            >
                                <ChevronRightIcon className="tree-caret" strokeWidth={2.4} />
                                <FolderIcon className="tree-folder" strokeWidth={1.7} />
                                <span className="tree-title">
                                    {chapter.number}. {chapter.title}
                                </span>
                                <span className="tree-count">
                                    {chapterDone}/{lessons.length}
                                </span>
                            </button>
                            {/* always rendered so opening and closing can animate */}
                            <div className="tree-fold">
                                <ul className="tree-lessons" aria-hidden={!isOpen}>
                                    {lessons.map(lesson => {
                                        let lessonClass = "tree-lesson";
                                        if (!lesson.isBuilt) lessonClass += " is-soon";
                                        if (completed.includes(lesson.id))
                                            lessonClass += " is-done";
                                        if (lesson.id === currentLessonId)
                                            lessonClass += " is-active";
                                        return (
                                            <li key={lesson.id}>
                                                <a
                                                    className={lessonClass}
                                                    href={`#/${lesson.id}/1`}
                                                    tabIndex={isOpen ? undefined : -1}
                                                    aria-current={
                                                        lesson.id === currentLessonId
                                                            ? "page"
                                                            : undefined
                                                    }
                                                >
                                                    <FileIcon strokeWidth={1.8} />
                                                    <span>{lesson.title}</span>
                                                </a>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </li>
                    );
                })}
            </ul>
            <div className="progress-pill">
                <strong>{t("progress")}</strong>
                <span className="meter">
                    <span style={{ width: `${(doneCount / COURSE.length) * 100}%` }} />
                </span>
                <span className="progress-pill-count">
                    {doneCount} / {COURSE.length}
                </span>
            </div>
        </aside>
    );
}
