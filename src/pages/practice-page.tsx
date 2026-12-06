import type { AnyLesson, Chapter } from "../lessons/types";

import { QuizPanel } from "../components/quiz-panel";

type PracticePageProps = {
    chapters: Chapter[];
    lessons: AnyLesson[];
    onComplete: (lessonId: string) => void;
};

/** Every lesson quiz on one page, grouped by chapter. */
export function PracticePage({ chapters, lessons, onComplete }: PracticePageProps) {
    return (
        <main className="sheet">
            <div className="sheet-inner">
                <h1 className="fresh">Practice</h1>
                <p className="muted fresh">
                    Every quiz from the course in one place. Finishing a quiz marks its lesson
                    complete.
                </p>
                {chapters.map(chapter => {
                    const chapterLessons = lessons.filter(
                        lesson => lesson.chapterId === chapter.id
                    );
                    if (chapterLessons.length === 0) return null;
                    return (
                        <section key={chapter.id} className="practice-chapter fresh">
                            <h2>
                                <span className="chip">{chapter.number}</span>
                                {chapter.title}
                            </h2>
                            {chapterLessons.map(lesson => (
                                <article key={lesson.id} className="card practice-card">
                                    <h3>
                                        <a href={`#/${lesson.id}/1`}>{lesson.title}</a>
                                    </h3>
                                    <QuizPanel
                                        questions={lesson.quiz}
                                        onComplete={() => onComplete(lesson.id)}
                                    />
                                </article>
                            ))}
                        </section>
                    );
                })}
            </div>
        </main>
    );
}
