const paths = {
  home: <path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" />,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  library: <path d="M5 4v16M10 4v16M14.5 5l5 14.5" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 15-5 16 0" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  play: <path d="M7 4.5v15l13-7.5z" fill="currentColor" />,
  pause: <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />,
  next: <path d="M5 5v14l10-7zM17 5h2.5v14H17z" fill="currentColor" />,
  previous: <path d="M19 5v14L9 12zM4.5 5H7v14H4.5z" fill="currentColor" />,
  shuffle: <path d="M3 7h3c5 0 7 10 12 10h3M3 17h3c2 0 3-1 4-3m4-4c1-2 2-3 4-3h3M18 4l3 3-3 3M18 14l3 3-3 3" />,
  repeat: <path d="M5 11V9a3 3 0 0 1 3-3h11m-3-3 3 3-3 3M19 13v2a3 3 0 0 1-3 3H5m3 3-3-3 3-3" />,
  heart: <path d="M12 20S3.5 15 3.5 8.8A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8.5 1.8C20.500 15 12 20 12 20z" />,
  down: <path d="m5 9 7 7 7-7" />,
  back: <path d="m14 5-7 7 7 7" />,
  list: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
  music: <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  video: <><rect x="3" y="5" width="18" height="14" rx="4" /><path d="m10 9 5 3-5 3z" fill="currentColor" /></>,
  upload: <path d="M12 16V4m-5 5 5-5 5 5M4 17v3h16v-3" />,
  trash: <path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13" />,
  trend: <path d="M5 20v-7M12 20V4M19 20v-11" />,
  spark: <path d="M12 3v18M3 12h18M6 6l12 12M18 6 6 18" />,
  moon: <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z" />,
  drum: <><ellipse cx="12" cy="8" rx="8" ry="4" /><path d="M4 8v8c0 5 16 5 16 0V8M8 12l2 7m6-7-2 7" /></>
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 22, filled }: { name: IconName; size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
