/** Small inline line icons (24×24 grid, stroke = currentColor). */

import type { ReactNode } from "react";

type IconProps = { size?: number; className?: string; strokeWidth?: number };

/** With no size the icon is 1.25em square, so the surrounding font-size sets it. */
function Svg({
    size,
    className,
    strokeWidth = 1.9,
    children,
}: IconProps & { children: ReactNode }) {
    return (
        <svg
            className={className ? `icon ${className}` : "icon"}
            width={size ?? "1.25em"}
            height={size ?? "1.25em"}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {children}
        </svg>
    );
}

/** The X (Twitter) logo, filled. */
export const XLogoIcon = ({ size }: IconProps) => (
    <svg width={size ?? "1em"} height={size ?? "1em"} viewBox="0 0 24 24" aria-hidden="true">
        <path
            fill="currentColor"
            d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z"
        />
    </svg>
);

/** AlgoSteps mark: a small staircase of three steps, the top one coral. */
export const BrandGlyph = () => (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path
            d="M2 15.5h14M2 15.5v-4h4.5v-4H11v-4h5v12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
            strokeLinecap="round"
        />
        <rect x="11" y="3.5" width="5" height="4" rx="0.6" fill="#e8694e" />
    </svg>
);

export const BookIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M12 6.5C10 5 7 4.5 3 4.8v13.4c4-.3 7 .2 9 1.8 2-1.6 5-2.1 9-1.8V4.8c-4-.3-7 .2-9 1.7Z" />
        <path d="M12 6.5V20" />
    </Svg>
);

export const CodeIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
    </Svg>
);

export const SheetIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M6 3h9l4 4v14H6z" />
        <path d="M14 3v5h5M9 13h7M9 17h7" />
    </Svg>
);

export const TrophyIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
        <path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8" />
    </Svg>
);

export const ChartIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
    </Svg>
);

export const SearchIcon = (props: IconProps) => (
    <Svg {...props}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
    </Svg>
);

export const GlobeIcon = (props: IconProps) => (
    <Svg {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </Svg>
);

export const ChevronDownIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="m6 9 6 6 6-6" />
    </Svg>
);

export const ChevronLeftIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="m15 6-6 6 6 6" />
    </Svg>
);

export const ChevronRightIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="m9 6 6 6-6 6" />
    </Svg>
);

export const SunIcon = (props: IconProps) => (
    <Svg {...props}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Svg>
);

export const MoonIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />
    </Svg>
);

export const MenuIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M4 6h16M4 12h16M4 18h16" />
    </Svg>
);

export const FolderIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
    </Svg>
);

export const FileIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M7 3h7l4 4v14H7z" />
        <path d="M14 3v4h4" />
    </Svg>
);

export const ListIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
    </Svg>
);

export const ArrowLeftIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M19 12H5M11 6l-6 6 6 6" />
    </Svg>
);

export const ArrowRightIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M5 12h14M13 6l6 6-6 6" />
    </Svg>
);

export const CheckIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="m5 12 5 5 9-10" />
    </Svg>
);

export const BulbIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
    </Svg>
);

export const AlertIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M12 4 2.5 20h19z" />
        <path d="M12 10v4M12 17h.01" />
    </Svg>
);

export const BoltIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
    </Svg>
);

export const InfoIcon = (props: IconProps) => (
    <Svg {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
    </Svg>
);

export const LayersIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="m12 3 9 5-9 5-9-5z" />
        <path d="m3 13 9 5 9-5" />
    </Svg>
);
