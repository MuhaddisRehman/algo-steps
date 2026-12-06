/** Small inline line icons (24×24 grid, stroke = currentColor). */

import type { ReactNode } from "react";

type IconProps = { size?: number };

function Svg({ size = 16, children }: IconProps & { children: ReactNode }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {children}
        </svg>
    );
}

export const BookIcon = (props: IconProps) => (
    <Svg {...props}>
        <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
        <path d="M4 21V5M8 7h7" />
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
