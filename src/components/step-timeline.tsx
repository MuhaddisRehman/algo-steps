type StepTimelineProps = {
    labels: string[];
    current: number;
    onSelect: (index: number) => void;
};

export function StepTimeline({ labels, current, onSelect }: StepTimelineProps) {
    return (
        <nav className="timeline fresh" aria-label="Steps in this lesson">
            <div className="timeline-head">
                <span>In this lesson</span>
                <span>
                    <kbd>←</kbd> <kbd>→</kbd> to step · Step {current + 1} of {labels.length}
                </span>
            </div>
            <div className="timeline-steps">
                {labels.map((label, index) => (
                    <button
                        key={index}
                        className={`timeline-step${index < current ? " is-seen" : ""}`}
                        aria-current={index === current ? "step" : undefined}
                        onClick={() => onSelect(index)}
                    >
                        <span className="timeline-dot">{index + 1}</span>
                        <span>{label}</span>
                    </button>
                ))}
            </div>
        </nav>
    );
}
