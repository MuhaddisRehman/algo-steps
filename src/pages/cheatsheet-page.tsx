import type { AnyLesson, Chapter } from "../lessons/types";

type CheatsheetPageProps = { chapters: Chapter[]; lessons: AnyLesson[] };

const GROWTH = [
    { name: "O(1)", label: "constant", steps: () => 1 },
    { name: "O(log n)", label: "logarithmic", steps: (n: number) => Math.ceil(Math.log2(n)) },
    { name: "O(n)", label: "linear", steps: (n: number) => n },
    {
        name: "O(n log n)",
        label: "linearithmic",
        steps: (n: number) => Math.ceil(n * Math.log2(n)),
    },
    { name: "O(n²)", label: "quadratic", steps: (n: number) => n * n },
];

export function CheatsheetPage({ chapters, lessons }: CheatsheetPageProps) {
    return (
        <main className="sheet">
            <div className="sheet-inner">
                <h1>Cheatsheet</h1>
                <p className="muted">Every algorithm in the course, with its cost at a glance.</p>
                <table>
                    <thead>
                        <tr>
                            <th>Algorithm</th>
                            <th>Chapter</th>
                            <th>Best</th>
                            <th>Average</th>
                            <th>Worst</th>
                            <th>Extra space</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lessons.map(lesson => (
                            <tr key={lesson.id}>
                                <td>
                                    <a href={`#/${lesson.id}/1`}>
                                        <strong>{lesson.title}</strong>
                                    </a>
                                    <div className="muted">{lesson.summary}</div>
                                </td>
                                <td>
                                    {
                                        chapters.find(chapter => chapter.id === lesson.chapterId)
                                            ?.title
                                    }
                                </td>
                                <td>
                                    <code>{lesson.complexity.best}</code>
                                </td>
                                <td>
                                    <code>{lesson.complexity.average}</code>
                                </td>
                                <td>
                                    <code>{lesson.complexity.worst}</code>
                                </td>
                                <td>
                                    <code>{lesson.complexity.space}</code>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <h2>How the classes grow</h2>
                <p className="muted">Steps needed as the input size n grows.</p>
                <table>
                    <thead>
                        <tr>
                            <th>Class</th>
                            {[10, 100, 1_000, 1_000_000].map(n => (
                                <th key={n}>n = {n.toLocaleString()}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {GROWTH.map(row => (
                            <tr key={row.name}>
                                <td>
                                    <code>{row.name}</code>{" "}
                                    <span className="muted">{row.label}</span>
                                </td>
                                {[10, 100, 1_000, 1_000_000].map(n => (
                                    <td key={n}>{row.steps(n).toLocaleString()}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </main>
    );
}
