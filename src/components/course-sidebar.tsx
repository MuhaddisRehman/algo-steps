import { useState } from "react";

import type { AnyLesson, Chapter } from "../lessons/types";

type CourseSidebarProps = {
    chapters: Chapter[];
    lessons: AnyLesson[];
    currentLessonId: string;
    completed: string[];
};

export function CourseSidebar({
    chapters,
    lessons,
    currentLessonId,
    completed,
}: CourseSidebarProps) {
    const currentChapter = lessons.find(lesson => lesson.id === currentLessonId)?.chapterId;
    const [openChapters, setOpenChapters] = useState<string[]>(() =>
        chapters.map(chapter => chapter.id)
    );
    const isOpen = (chapterId: string) =>
        openChapters.includes(chapterId) || chapterId === currentChapter;
    const toggle = (chapterId: string) =>
        setOpenChapters(previous =>
            previous.includes(chapterId)
                ? previous.filter(id => id !== chapterId)
                : [...previous, chapterId]
        );
    const doneCount = lessons.filter(lesson => completed.includes(lesson.id)).length;

    return (
        <aside className="sidebar" aria-label="Course">
            <div className="sidebar-head">
                Course <small>{lessons.length} lessons</small>
            </div>
            <div className="chapters">
                {chapters.map(chapter => {
                    const chapterLessons = lessons.filter(
                        lesson => lesson.chapterId === chapter.id
                    );
                    const chapterDone = chapterLessons.filter(lesson =>
                        completed.includes(lesson.id)
                    ).length;
                    return (
                        <div key={chapter.id}>
                            <button
                                className="chapter-button"
                                aria-expanded={isOpen(chapter.id)}
                                onClick={() => toggle(chapter.id)}
                            >
                                <span className="chevron">›</span>
                                {chapter.number}. {chapter.title}
                                <span className="chapter-count">
                                    {chapterDone}/{chapterLessons.length}
                                </span>
                            </button>
                            {isOpen(chapter.id)
                                ? chapterLessons.map(lesson => (
                                      <a
                                          key={lesson.id}
                                          className="lesson-link"
                                          href={`#/${lesson.id}/1`}
                                          aria-current={
                                              lesson.id === currentLessonId ? "page" : undefined
                                          }
                                      >
                                          {lesson.title}
                                          {completed.includes(lesson.id) ? (
                                              <span className="lesson-done" aria-label="completed">
                                                  ✓
                                              </span>
                                          ) : null}
                                      </a>
                                  ))
                                : null}
                        </div>
                    );
                })}
            </div>
            <div className="progress">
                Progress
                <div className="progress-track">
                    <div
                        className="progress-fill"
                        style={{ width: `${(doneCount / lessons.length) * 100}%` }}
                    />
                </div>
                {doneCount} / {lessons.length}
            </div>
        </aside>
    );
}
