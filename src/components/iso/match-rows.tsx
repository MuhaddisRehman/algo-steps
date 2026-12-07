import type { BlockTone } from "./block";

import { Block } from "./block";
import { slotX } from "./layout";
import { BlockRow } from "./block-row";
import { FloorText } from "./floor-text";

type MatchRowsProps = {
    text: string;
    pattern: string;
    /** Text index under the pattern's first letter. */
    shift: number;
    textTones: BlockTone[];
    patternTones: BlockTone[];
    /** Pattern letter raised for the comparison being made, or null. */
    lifted?: number | null;
    gap?: number;
};

/** Distance from the text row to the pattern row in front of it. */
export const PATTERN_ROW_Y = 2.9;

/**
 * A text on a shelf with a pattern lined up in front of it, for string searching. Changing
 * `shift` slides the pattern along the text.
 */
export function MatchRows({
    text,
    pattern,
    shift,
    textTones,
    patternTones,
    lifted = null,
    gap = 1.2,
}: MatchRowsProps) {
    return (
        <g>
            <BlockRow
                cells={[...text].map((letter, index) => ({
                    label: letter,
                    tone: textTones[index],
                }))}
                gap={gap}
            />
            {Array.from(pattern, (_, index) => (
                <FloorText
                    key={`index-${index}`}
                    at={[slotX(shift + index, gap) + 0.5, PATTERN_ROW_Y + 1.5, 0]}
                    text={String(index)}
                    size={12}
                />
            ))}
            {[...pattern].map((letter, index) => (
                <Block
                    key={`pattern-${index}`}
                    x={slotX(shift + index, gap)}
                    y={PATTERN_ROW_Y}
                    z={index === lifted ? 0.5 : 0}
                    h={0.7}
                    label={letter}
                    tone={patternTones[index]}
                    enterDelay={index * 45}
                />
            ))}
        </g>
    );
}
