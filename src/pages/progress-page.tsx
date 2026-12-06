import type { AnyLesson, Chapter } from "../lessons/types";

type ProgressPageProps = { chapters: Chapter[]; lessons: AnyLesson[]; completed: string[] };

export function ProgressPage({ chapters, lessons, completed }: ProgressPageProps) {
    const doneCount = lessons.filter(lesson => completed.includes(lesson.id)).length;
    const nextLesson = lessons.find(lesson => !completed.includes(lesson.id));
    return (
        <main className="sheet">
            <div className="sheet-inner">
                <h1 className="fresh">Progress</h1>
                <div className="progress-hero card fresh">
                    <div>
                        <div className="progress-big">
                            {doneCount}
                            <span> / {lessons.length}</span>
                        </div>
                        <p className="muted">lessons completed</p>
                    </div>
                    {nextLesson ? (
                        <a className="button button-primary" href={`#/${nextLesson.id}/1`}>
                            <span>Continue: {nextLesson.title}</span>
                            <span>→</span>
                        </a>
                    ) : (
                        <p className="quiz-score">Course complete.</p>
                    )}
                </div>
                {chapters.map(chapter => {
                    const chapterLessons = lessons.filter(
                        lesson => lesson.chapterId === chapter.id
                    );
                    const chapterDone = chapterLessons.filter(lesson =>
                        completed.includes(lesson.id)
                    ).length;
                    return (
                        <section key={chapter.id} className="card progress-chapter fresh">
                            <div className="bar-row progress-chapter-head">
                                <strong>
                                    {chapter.number}. {chapter.title}
                                </strong>
                                <div className="bar-track">
                                    <div
                                        className="bar-fill"
                                        style={{
                                            width: `${(chapterDone / chapterLessons.length) * 100}%`,
                                        }}
                                    />
                                </div>
                                <span className="stat-value">
                                    {chapterDone}/{chapterLessons.length}
                                </span>
                            </div>
                            {chapterLessons.map(lesson => (
                                <a
                                    key={lesson.id}
                                    className="lesson-link"
                                    href={`#/${lesson.id}/1`}
                                >
                                    {lesson.title}
                                    {completed.includes(lesson.id) ? (
                                        <span className="lesson-done">✓ done</span>
                                    ) : (
                                        <span className="lesson-done muted">not started</span>
                                    )}
                                </a>
                            ))}
                        </section>
                    );
                })}
            </div>
        </main>
    );
}
