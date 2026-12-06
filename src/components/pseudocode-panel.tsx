import { Fragment } from "react";

const KEYWORDS = new Set([
    "if",
    "else",
    "else:",
    "while",
    "for",
    "return",
    "in",
    "and",
    "or",
    "not",
]);

type PseudocodePanelProps = { lines: string[]; activeLines: number[] };

export function PseudocodePanel({ lines, activeLines }: PseudocodePanelProps) {
    return (
        <section className="card fresh">
            <h2>Pseudocode</h2>
            <pre className="pseudocode">
                {lines.map((line, index) => (
                    <div
                        key={index}
                        className={`pseudocode-line${activeLines.includes(index + 1) ? " is-active" : ""}`}
                    >
                        <code>
                            {line.split(/(\s+)/).map((word, wordIndex) => (
                                <Fragment key={wordIndex}>
                                    {KEYWORDS.has(word) ? (
                                        <span className="keyword">{word}</span>
                                    ) : (
                                        word
                                    )}
                                </Fragment>
                            ))}
                        </code>
                    </div>
                ))}
            </pre>
        </section>
    );
}
