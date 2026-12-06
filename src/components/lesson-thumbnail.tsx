import { Block } from "./iso/block";

/** The little staircase of blocks shown next to the chapter name. */
export function LessonThumbnail() {
    return (
        <svg className="lesson-thumb" viewBox="-60 -78 120 92" aria-hidden="true">
            <defs>
                <pattern
                    id="thumb-stripes"
                    patternUnits="userSpaceOnUse"
                    width={6}
                    height={6}
                    patternTransform="rotate(-35)"
                >
                    <rect width={6} height={6} style={{ fill: "var(--block-right)" }} />
                    <rect
                        width={2.4}
                        height={6}
                        style={{ fill: "var(--block-stripe)", opacity: 0.55 }}
                    />
                </pattern>
            </defs>
            <g transform="scale(0.42)">
                {[0, 1, 2, 3].map(index => (
                    <Block
                        key={index}
                        x={0}
                        y={-index * 1.1}
                        w={1.6}
                        d={1}
                        h={0.6 + index * 0.55}
                        isStatic
                    />
                ))}
            </g>
        </svg>
    );
}
