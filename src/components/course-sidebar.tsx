import { useState } from "react";

import { COURSE } from "../lessons";
import { useLanguage } from "../lib/use-language";
import { CHAPTERS } from "../lessons/catalogue";
import { CheckIcon, ChevronRightIcon, FileIcon, FolderIcon } from "./icons";

type CourseSidebarProps = { currentLessonId: string; completed: string[] };

export function CourseSidebar({ currentLessonId, completed }: CourseSidebarProps) {
    const { t } = useLanguage();
    const currentChapter = COURSE.find(lesson => lesson.id === currentLessonId)?.chapterId;
    const [openChapters, setOpenChapters] = useState<string[]>(() =>
        currentChapter ? [currentChapter] : []
    );
    const isOpen = (chapterId: string) => openChapters.includes(chapterId);
    const toggle = (chapterId: string) =>
        setOpenChapters(previous =>
            previous.includes(chapterId)
                ? previous.filter(id => id !== chapterId)
                : [...previous, chapterId]
        );
    const doneCount = COURSE.filter(lesson => completed.includes(lesson.id)).length;

    return (
        <aside className="sidebar" aria-label={t("course")}>
            <div className="sidebar-head">
                {t("course")} <small>· {t("lessonsCount", { count: COURSE.length })}</small>
            </div>
            <div className="chapters">
                {CHAPTERS.map(chapter => {
                    const lessons = COURSE.filter(lesson => lesson.chapterId === chapter.id);
                    const chapterDone = lessons.filter(lesson =>
                        completed.includes(lesson.id)
                    ).length;
                    const isCurrent = chapter.id === currentChapter;
                    return (
                        <div key={chapter.id}>
                            <button
                                className={`chapter-button${isCurrent ? " is-current" : ""}`}
                                aria-expanded={isOpen(chapter.id)}
                                onClick={() => toggle(chapter.id)}
                            >
                                <span className="chevron">
                                    <ChevronRightIcon size={13} />
                                </span>
                                <span className="folder">
                                    <FolderIcon size={15} />
                                </span>
                                <span className="chapter-name">
                                    {chapter.number} {chapter.title}
                                </span>
                                <span className="chapter-count">
                                    {chapterDone}/{lessons.length}
                                </span>
                            </button>
                            {isOpen(chapter.id) ? (
                                <div className="chapter-lessons">
                                    {lessons.map(lesson => (
                                        <a
                                            key={lesson.id}
                                            className={`lesson-link${lesson.module ? "" : " is-soon"}`}
                                            href={`#/${lesson.id}/1`}
                                            aria-current={
                                                lesson.id === currentLessonId ? "page" : undefined
                                            }
                                        >
                                            <FileIcon size={14} />
                                            <span>{lesson.title}</span>
                                            {completed.includes(lesson.id) ? (
                                                <span
                                                    className="lesson-done"
                                                    aria-label="completed"
                                                >
                                                    <CheckIcon size={13} />
                                                </span>
                                            ) : null}
                                        </a>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    );
                })}
            </div>
            <div className="progress">
                <div className="progress-label">
                    <span>{t("progress")}</span>
                    <span>
                        {doneCount}/{COURSE.length}
                    </span>
                </div>
                <div className="progress-track">
                    <div
                        className="progress-fill"
                        style={{ width: `${(doneCount / COURSE.length) * 100}%` }}
                    />
                </div>
            </div>
        </aside>
    );
}
