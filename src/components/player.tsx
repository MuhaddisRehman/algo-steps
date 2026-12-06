import { useEffect, useState } from "react";

const PLAY_DELAY_MS = 900;

type PlayerProps = { frameIndex: number; frameCount: number; onChange: (index: number) => void };

/** Play / pause / scrub controls for stepping through an algorithm run. */
export function Player({ frameIndex, frameCount, onChange }: PlayerProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const isAtEnd = frameIndex >= frameCount - 1;

    useEffect(() => {
        if (!isPlaying) return undefined;
        if (isAtEnd) {
            setIsPlaying(false);
            return undefined;
        }
        const timer = window.setTimeout(() => onChange(frameIndex + 1), PLAY_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [isPlaying, isAtEnd, frameIndex, onChange]);

    return (
        <div className="player">
            <button
                className="button button-small"
                onClick={() => onChange(Math.max(0, frameIndex - 1))}
                disabled={frameIndex === 0}
                aria-label="Previous frame"
            >
                ‹
            </button>
            <button
                className="button button-small"
                onClick={() => {
                    if (isAtEnd) onChange(0);
                    setIsPlaying(!isPlaying || isAtEnd);
                }}
                aria-label={isPlaying ? "Pause" : "Play"}
            >
                {isPlaying ? "Pause" : isAtEnd ? "Replay" : "Play"}
            </button>
            <button
                className="button button-small"
                onClick={() => onChange(Math.min(frameCount - 1, frameIndex + 1))}
                disabled={isAtEnd}
                aria-label="Next frame"
            >
                ›
            </button>
            <input
                type="range"
                min={0}
                max={frameCount - 1}
                value={frameIndex}
                onChange={event => {
                    setIsPlaying(false);
                    onChange(Number(event.target.value));
                }}
                aria-label="Scrub through the run"
            />
            <span className="player-count">
                {frameIndex + 1}/{frameCount}
            </span>
        </div>
    );
}
