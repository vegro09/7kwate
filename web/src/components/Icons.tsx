import React from "react";

interface IconProps {
  size?: number;
  style?: React.CSSProperties;
}

const baseProps = (size: number): React.SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
});

export const Search: React.FC<IconProps> = ({ size = 18, style }) => (
  <svg {...baseProps(size)} style={style}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

export const Headphones: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
  </svg>
);

export const BookOpen: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

export const ArrowRight: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

export const Play: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <polygon points="6 3 20 12 6 21 6 3" />
  </svg>
);

export const Pause: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <rect x="6" y="4" width="4" height="16" />
    <rect x="14" y="4" width="4" height="16" />
  </svg>
);

export const RotateCcw: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const RotateCw: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

export const Moon: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

export const Sun: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

export const Download: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

export const Check: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const Languages: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <path d="m5 8 6 6" />
    <path d="m4 14 6-6 2-3" />
    <path d="M2 5h12" />
    <path d="M7 2h1" />
    <path d="m22 22-5-10-5 10" />
    <path d="M14 18h6" />
  </svg>
);

export const Volume2: React.FC<IconProps> = ({ size = 16, style }) => (
  <svg {...baseProps(size)} style={style}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);
