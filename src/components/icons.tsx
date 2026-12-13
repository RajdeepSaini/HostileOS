import { useId, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const safeId = (raw: string) => raw.replace(/[^a-zA-Z0-9_-]/g, "");

/* ── Tray / system ─────────────────────────────────────────────── */

export function WifiIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M2.6 9.4a13.6 13.6 0 0 1 18.8 0" />
        <path d="M5.7 12.6a9.2 9.2 0 0 1 12.6 0" />
        <path d="M8.8 15.8a4.8 4.8 0 0 1 6.4 0" />
      </g>
      <circle cx="12" cy="19" r="1.25" fill="currentColor" />
    </svg>
  );
}

export function BatteryIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="2.75" y="7.25" width="16.5" height="9.5" rx="2.25" {...stroke} />
      <path d="M21.5 10.5v3" {...stroke} />
      <rect x="4.75" y="9.25" width="9.5" height="5.5" rx="0.9" fill="currentColor" />
    </svg>
  );
}

export function VolumeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        <path d="M15.4 9.2a4 4 0 0 1 0 5.6" />
        <path d="M18 6.8a7.5 7.5 0 0 1 0 10.4" />
      </g>
    </svg>
  );
}

export function ChevronUpIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="m6 15 6-6 6 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PowerIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M12 3.25v8" />
        <path d="M6.6 6.4a8 8 0 1 0 10.8 0" />
      </g>
    </svg>
  );
}

export function AccessibilityIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <circle cx="12" cy="12" r="9.25" />
        <path d="M7.4 10.1 12 11.1l4.6-1" />
        <path d="M12 11.1v3.2l-2.3 3.9M12 14.3l2.3 3.9" />
      </g>
      <circle cx="12" cy="7.5" r="1.35" fill="currentColor" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <rect x="4.75" y="10.5" width="14.5" height="9.75" rx="2" />
        <path d="M8.25 10.5V7.75a3.75 3.75 0 0 1 7.5 0v2.75" />
      </g>
    </svg>
  );
}

export function ReplayIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
        <path d="M4.5 4.5v4.25h4.25" />
      </g>
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M5 12h13.5" />
        <path d="m13 6.5 5.5 5.5-5.5 5.5" />
      </g>
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" {...props}>
      <path d="m3.5 3.5 9 9m0-9-9 9" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export function CloudSunIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <circle cx="8.25" cy="8.25" r="3.25" />
        <path d="M8.25 1.9v1.4M2.9 8.25h1.4M4.45 4.45l1 1M12.05 4.45l-1 1" />
        <path d="M10.4 19.5a3.6 3.6 0 0 1-.5-7.16 5.2 5.2 0 0 1 9.86 1.66A3.9 3.9 0 0 1 19 19.5Z" />
      </g>
    </svg>
  );
}

/* ── Taskbar ───────────────────────────────────────────────────── */

export function StartIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g fill="currentColor">
        <rect x="2.6" y="2.6" width="8.4" height="8.4" rx="0.6" />
        <rect x="13" y="2.6" width="8.4" height="8.4" rx="0.6" />
        <rect x="2.6" y="13" width="8.4" height="8.4" rx="0.6" />
        <rect x="13" y="13" width="8.4" height="8.4" rx="0.6" />
      </g>
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <circle cx="10.75" cy="10.75" r="6.75" />
        <path d="m15.75 15.75 4.25 4.25" />
      </g>
    </svg>
  );
}

export function TaskViewIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <rect x="2.75" y="5.25" width="12" height="13.5" rx="1.6" />
        <path d="M17.25 7.25h3.2a.8.8 0 0 1 .8.8v9.7a.8.8 0 0 1-.8.8h-3.2" />
      </g>
    </svg>
  );
}

export function WidgetsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <rect x="3.25" y="3.25" width="7.5" height="7.5" rx="1.4" />
        <rect x="13.25" y="3.25" width="7.5" height="4.5" rx="1.4" />
        <rect x="13.25" y="10.25" width="7.5" height="10.5" rx="1.4" />
        <rect x="3.25" y="13.25" width="7.5" height="7.5" rx="1.4" />
      </g>
    </svg>
  );
}

export function ChatIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M20.75 12.5c0 3.9-3.9 7-8.75 7a10 10 0 0 1-2.6-.33L4.25 20.5l1.3-3.6A6.6 6.6 0 0 1 3.25 12.5c0-3.9 3.9-7 8.75-7s8.75 3.1 8.75 7Z" />
      </g>
    </svg>
  );
}

export function FolderIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M2.75 6.5A1.75 1.75 0 0 1 4.5 4.75h4.1l1.7 2.2h7.45a1.75 1.75 0 0 1 1.75 1.75v8.55A1.75 1.75 0 0 1 17.75 19h-13A1.75 1.75 0 0 1 3 17.25Z"
        fill="#F7C948"
        stroke="#C99A15"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path d="M3 9.25h18v8A1.75 1.75 0 0 1 19.25 19h-13A1.75 1.75 0 0 1 4.5 17.25Z" fill="#FFD96B" />
    </svg>
  );
}

export function EdgeIcon(props: IconProps) {
  const id = `edge-${safeId(useId())}`;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#37C1F0" />
          <stop offset="1" stopColor="#1C6DD0" />
        </linearGradient>
        <linearGradient id={`${id}-b`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#0C59A4" />
          <stop offset="1" stopColor="#1DB9A0" />
        </linearGradient>
      </defs>
      <path
        d="M21.6 12.6c-.5-4.6-3.6-7.4-8-7.4-4.7 0-8.4 3.4-8.4 8 0 4.3 3.2 6.8 7.1 6.8 3.4 0 5.8-1.7 6.6-4.4-1.9 1.3-4.3 1.9-6.5 1.5-2.6-.5-3.6-2.4-3.1-4.6 1.4 1.5 3.6 2.4 6 2.4 2.8 0 5.2-1 6.3-2.3Z"
        fill={`url(#${id}-a)`}
      />
      <path
        d="M12.3 20c-4.9 0-8.9-3.5-8.9-8.1 0-3.1 1.8-5.9 4.5-7.2-1.8 1.9-2.5 4.9-1.5 7.4 1.1 2.8 3.9 4.3 6.8 4.1 1.9-.1 3.7-.9 5-2-.7 3.4-3.1 5.8-5.9 5.8Z"
        fill={`url(#${id}-b)`}
        opacity="0.92"
      />
    </svg>
  );
}

export function StoreIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M4.4 7.75h15.2l-1.2 12.1a1.4 1.4 0 0 1-1.4 1.3H7a1.4 1.4 0 0 1-1.4-1.3Z" fill="#7C9BD1" />
      <path d="M8.6 8.6V6.4a3.4 3.4 0 0 1 6.8 0v2.2" fill="none" stroke="#4F6FA8" strokeWidth="1.4" />
    </svg>
  );
}

export function PhotosIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="2.75" y="4.75" width="18.5" height="14.5" rx="2" fill="#4E8FE0" />
      <circle cx="8.4" cy="9.6" r="1.9" fill="#FFE08A" />
      <path d="M4 17.6 9.4 12l3.2 3.4 2.7-2.3 4.7 4.5v1.3H4Z" fill="#2F6BB5" />
    </svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <circle cx="12" cy="12" r="3.1" />
        <path d="M12 2.75v2.4M12 18.85v2.4M21.25 12h-2.4M5.15 12h-2.4M18.42 5.58l-1.7 1.7M7.28 16.72l-1.7 1.7M18.42 18.42l-1.7-1.7M7.28 7.28l-1.7-1.7" />
      </g>
    </svg>
  );
}

export function TerminalIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="2.75" y="4.25" width="18.5" height="15.5" rx="2" fill="#2B2B2B" />
      <path d="m6.5 9.5 3 2.5-3 2.5M11.5 15.5h6" fill="none" stroke="#60CDFF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MonitorIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <rect x="2.75" y="3.75" width="18.5" height="13" rx="1.6" />
        <path d="M8.5 20.25h7M12 16.75v3.5" />
      </g>
    </svg>
  );
}

export function RecycleBinIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M5.25 7.25h13.5l-1 12.1a1.5 1.5 0 0 1-1.5 1.4H7.75a1.5 1.5 0 0 1-1.5-1.4Z" fill="#C9D6E4" stroke="#8FA3BA" strokeWidth="0.9" />
      <path d="M4 5.5h16M9.5 5.5V4.2A1.2 1.2 0 0 1 10.7 3h2.6a1.2 1.2 0 0 1 1.2 1.2v1.3" fill="none" stroke="#8FA3BA" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M9.75 10v7M12 10v7M14.25 10v7" stroke="#8FA3BA" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function DocumentIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M5.5 3.25h8l5 5v12.5h-13Z" fill="#F3F6FB" stroke="#9DB2CC" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M13.5 3.25v5h5" fill="none" stroke="#9DB2CC" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M8 12h8M8 15h8M8 18h5" stroke="#7C93AE" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function VideoIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect x="2.75" y="5.25" width="13" height="13.5" rx="2" fill="#E4B0DA" stroke="#B87FB4" strokeWidth="0.9" />
      <path d="m16.5 12.5 5-3v9.5l-5-3Z" fill="#D79FCF" stroke="#B87FB4" strokeWidth="0.9" strokeLinejoin="round" />
    </svg>
  );
}

export function NotepadIcon(props: IconProps) {
  const id = `np-${safeId(useId())}`;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7AD8FF" />
          <stop offset="1" stopColor="#2B88D8" />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1B66B8" />
          <stop offset="1" stopColor="#0F4E96" />
        </linearGradient>
      </defs>
      <rect x="4.25" y="3.5" width="15.5" height="17.5" rx="2.2" fill={`url(#${id}-body)`} />
      <path d="M4.25 5.7A2.2 2.2 0 0 1 6.45 3.5h11.1a2.2 2.2 0 0 1 2.2 2.2v1.6H4.25Z" fill={`url(#${id}-top)`} />
      <path d="M7.5 2.4v2.3M12 2.4v2.3M16.5 2.4v2.3" stroke="#C5E9FF" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M7.4 10.7h9.2M7.4 13.7h9.2M7.4 16.7h5.8" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" opacity="0.92" />
    </svg>
  );
}

export function PhoneLinkIcon(props: IconProps) {
  const id = `pl-${safeId(useId())}`;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#56C4FF" />
          <stop offset="1" stopColor="#0E63C6" />
        </linearGradient>
        <linearGradient id={`${id}-scr`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E6F4FF" />
          <stop offset="1" stopColor="#B4DCFF" />
        </linearGradient>
      </defs>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" fill={`url(#${id}-bg)`} />
      <rect x="7.4" y="4.6" width="9.2" height="13.6" rx="1.1" fill={`url(#${id}-scr)`} />
      <rect x="10.2" y="3.3" width="3.6" height="0.7" rx="0.35" fill="#0B478C" opacity="0.65" />
      <rect x="10.2" y="19.3" width="3.6" height="0.85" rx="0.42" fill="#E6F4FF" opacity="0.9" />
      <path
        d="M10.4 9.5c0-.45.35-.8.8-.8h.45c.22 0 .41.15.47.36l.28.98a.5.5 0 0 1-.14.5l-.44.4a4.2 4.2 0 0 0 1.75 1.75l.4-.44a.5.5 0 0 1 .5-.14l.98.28a.49.49 0 0 1 .36.47v.45c0 .45-.35.8-.8.8A4.6 4.6 0 0 1 10.4 9.5Z"
        fill="#0E63C6"
      />
    </svg>
  );
}

export function CalculatorIcon(props: IconProps) {
  const id = `calc-${safeId(useId())}`;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5D6B7D" />
          <stop offset="1" stopColor="#343E4B" />
        </linearGradient>
      </defs>
      <rect x="4" y="2.75" width="16" height="18.5" rx="2.4" fill={`url(#${id}-body)`} />
      <rect x="6.2" y="4.9" width="11.6" height="4.2" rx="1" fill="#CBE7FF" />
      <rect x="6.2" y="10.8" width="3.2" height="2.8" rx="0.6" fill="#E8EEF5" opacity="0.92" />
      <rect x="10.4" y="10.8" width="3.2" height="2.8" rx="0.6" fill="#E8EEF5" opacity="0.92" />
      <rect x="14.6" y="10.8" width="3.2" height="2.8" rx="0.6" fill="#8CCBFF" />
      <rect x="6.2" y="14.8" width="3.2" height="2.8" rx="0.6" fill="#E8EEF5" opacity="0.92" />
      <rect x="10.4" y="14.8" width="3.2" height="2.8" rx="0.6" fill="#E8EEF5" opacity="0.92" />
      <rect x="14.6" y="14.8" width="3.2" height="4.4" rx="0.6" fill="#2A8BE0" />
    </svg>
  );
}

/* ── App glyphs ────────────────────────────────────────────────── */

export function PhoneCallIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M6.6 3.5h2.2a1.4 1.4 0 0 1 1.35 1.05l.8 3.05a1.4 1.4 0 0 1-.4 1.36L9.1 10.3a12.3 12.3 0 0 0 4.6 4.6l1.34-1.45a1.4 1.4 0 0 1 1.36-.4l3.05.8a1.4 1.4 0 0 1 1.05 1.35v2.2a2.1 2.1 0 0 1-2.25 2.1A15.8 15.8 0 0 1 4.5 5.75 2.1 2.1 0 0 1 6.6 3.5Z"
        {...stroke}
      />
    </svg>
  );
}

export function PhoneOffIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M3.3 14.4c4.9-4.5 12.5-4.5 17.4 0a1.4 1.4 0 0 1 .1 2l-1.5 1.6a1.4 1.4 0 0 1-1.7.26l-2.6-1.45a1.4 1.4 0 0 1-.7-1.15l-.06-1.35a10.6 10.6 0 0 0-4.48 0l-.06 1.35a1.4 1.4 0 0 1-.7 1.15l-2.6 1.45a1.4 1.4 0 0 1-1.7-.26l-1.5-1.6a1.4 1.4 0 0 1 .1-2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function BackspaceIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M9 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-6-6 6-6Z" />
        <path d="m12 9.5 5 5M17 9.5l-5 5" />
      </g>
    </svg>
  );
}

export function MicOffIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M12 3.5a2.75 2.75 0 0 1 2.75 2.75v4.5M9.25 9.25v2.5a2.75 2.75 0 0 0 4.6 2.04" />
        <path d="M6 11.5a6 6 0 0 0 9.6 4.8M18 11.5a6 6 0 0 1-.65 2.72M12 17.5v3M8.75 20.5h6.5M3.5 3.5l17 17" />
      </g>
    </svg>
  );
}

export function DropIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M12 3.2c-3 4.2-6 7.6-6 11.1a6 6 0 0 0 12 0c0-3.5-3-6.9-6-11.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function HistoryIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M4.2 12a7.8 7.8 0 1 0 2.3-5.5L4.2 8.8" />
        <path d="M4.2 4.5v4.3h4.3" />
        <path d="M12 7.8V12l2.9 1.8" />
      </g>
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" {...stroke} />
    </svg>
  );
}

export function WarningIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M12 3.5 2.8 19.5a1.2 1.2 0 0 0 1.04 1.8h16.32a1.2 1.2 0 0 0 1.04-1.8L12 3.5Z"
        fill="#FCE100"
        stroke="#9A7B00"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M12 9.5v5.2" stroke="#1F1F1F" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="12" cy="17.6" r="1.05" fill="#1F1F1F" />
    </svg>
  );
}

/* ── Windows furniture ─────────────────────────────────────────── */

/** The classic blue/yellow UAC shield. */
export function UacShieldIcon(props: IconProps) {
  const id = `uac-${safeId(useId())}`;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <defs>
        <clipPath id={id}>
          <path d="M12 1.8 3.6 5v6.3c0 5.2 3.5 9.6 8.4 11 4.9-1.4 8.4-5.8 8.4-11V5L12 1.8Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect x="0" y="0" width="12" height="12" fill="#2D7DE0" />
        <rect x="12" y="0" width="12" height="12" fill="#FFC83D" />
        <rect x="0" y="12" width="12" height="12" fill="#FFC83D" />
        <rect x="12" y="12" width="12" height="12" fill="#2D7DE0" />
      </g>
      <path
        d="M12 1.8 3.6 5v6.3c0 5.2 3.5 9.6 8.4 11 4.9-1.4 8.4-5.8 8.4-11V5L12 1.8Z"
        fill="none"
        stroke="rgba(0,0,0,0.25)"
        strokeWidth="0.6"
      />
    </svg>
  );
}

/** App icon for "I_Scanned_The_QR_Code.exe". */
export function QrAppIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <rect x="1" y="1" width="30" height="30" rx="6" fill="#E9F2FC" stroke="#C7DCF4" />
      <g fill="#0F5FB8">
        <path d="M6 6h8v8H6zM8 8v4h4V8zM18 6h8v8h-8zM20 8v4h4V8zM6 18h8v8H6zM8 20v4h4v-4z" fillRule="evenodd" />
        <rect x="9" y="9" width="2" height="2" />
        <rect x="21" y="9" width="2" height="2" />
        <rect x="9" y="21" width="2" height="2" />
        <rect x="17" y="17" width="3" height="3" />
        <rect x="22" y="17" width="4" height="2" />
        <rect x="20" y="20" width="2" height="3" />
        <rect x="23" y="21" width="3" height="5" />
        <rect x="17" y="23" width="4" height="3" />
      </g>
    </svg>
  );
}

/** Windows' default account silhouette. */
export function PersonGlyph(props: IconProps) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" {...props}>
      <circle cx="32" cy="23" r="11" fill="currentColor" />
      <path d="M11 54c1.8-11.2 10.4-18 21-18s19.2 6.8 21 18" fill="currentColor" />
    </svg>
  );
}

/* ── File Explorer & Edge glyphs ───────────────────────────────── */

export function RecycleBinFullIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      {/* Crumpled papers peeking out */}
      <path d="M7.2 7.2 8.6 4.4l3.1 1.4 2-2 2.9 2.3-.4 1.4Z" fill="#FFFFFF" stroke="#9DB2CC" strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M10.4 7.1 12.2 4.8l2.7 1.9-.6 1Z" fill="#FDE7E9" stroke="#C42B1C" strokeWidth="0.55" opacity="0.85" />
      <path d="M5.25 7.25h13.5l-1 12.1a1.5 1.5 0 0 1-1.5 1.4H7.75a1.5 1.5 0 0 1-1.5-1.4Z" fill="#B9CBE0" stroke="#7B93AE" strokeWidth="0.9" />
      <path d="M4 5.9h16" fill="none" stroke="#7B93AE" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M9.75 10v7M12 10v7M14.25 10v7" stroke="#7B93AE" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M19 12H5.5" />
        <path d="m11 6.5-5.5 5.5 5.5 5.5" />
      </g>
    </svg>
  );
}

export function ArrowUpIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M12 19V5.5" />
        <path d="m6.5 11 5.5-5.5 5.5 5.5" />
      </g>
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="m9 6 6 6-6 6" {...stroke} />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="m6 9 6 6 6-6" {...stroke} />
    </svg>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
        <path d="M19.5 4.5v4.25h-4.25" />
      </g>
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M3.5 10.8 12 3.8l8.5 7V19a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6h-5v6H5A1.5 1.5 0 0 1 3.5 19Z" />
      </g>
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M12 5v14M5 12h14" {...stroke} />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <rect x="8.5" y="8.5" width="11" height="11" rx="1.8" />
        <path d="M15.5 8.5V6.3A1.8 1.8 0 0 0 13.7 4.5H6.3A1.8 1.8 0 0 0 4.5 6.3v7.4a1.8 1.8 0 0 0 1.8 1.8h2.2" />
      </g>
    </svg>
  );
}

export function CutIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <circle cx="6.5" cy="7.5" r="2.5" />
        <circle cx="6.5" cy="16.5" r="2.5" />
        <path d="M19.5 6 8.8 15M8.8 9l10.7 9" />
      </g>
    </svg>
  );
}

export function PasteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <rect x="5.5" y="5.5" width="13" height="15" rx="2" />
        <rect x="9" y="3.25" width="6" height="3.5" rx="1" />
        <path d="M9 11.5h6M9 15h4" />
      </g>
    </svg>
  );
}

export function RenameIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M4 16.5V20h3.5L18.2 9.3a1.5 1.5 0 0 0 0-2.1l-1.4-1.4a1.5 1.5 0 0 0-2.1 0Z" />
        <path d="m13.2 7.3 3.5 3.5" />
      </g>
    </svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M4.5 6.75h15M9.5 6.75V4.8a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.95" />
        <path d="M6.5 6.75 7.3 18.8a1.6 1.6 0 0 0 1.6 1.45h6.2a1.6 1.6 0 0 0 1.6-1.45l.8-12.05" />
        <path d="M10.2 10.5v6M13.8 10.5v6" />
      </g>
    </svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <circle cx="12" cy="12" r="8.75" />
        <path d="M12 11v5" />
      </g>
      <circle cx="12" cy="8" r="1" fill="currentColor" />
    </svg>
  );
}

export function SortIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M7 5v14M7 19l-3-3M7 19l3-3" />
        <path d="M17 19V5M17 5l-3 3M17 5l3 3" />
      </g>
    </svg>
  );
}

export function GridIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
      </g>
    </svg>
  );
}

export function ListIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M4.5 7h15M4.5 12h15M4.5 17h15" {...stroke} />
    </svg>
  );
}

export function DriveIcon({ danger, ...props }: IconProps & { danger?: boolean }) {
  const id = `drv-${safeId(useId())}`;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E6ECF3" />
          <stop offset="1" stopColor="#B8C5D4" />
        </linearGradient>
      </defs>
      <path d="M4.5 6.5A1.8 1.8 0 0 1 6.3 5h11.4a1.8 1.8 0 0 1 1.8 1.5l1.5 7.5H3Z" fill={`url(#${id})`} stroke="#7D8FA3" strokeWidth="0.8" />
      <rect x="3" y="13.2" width="18" height="5.8" rx="1.5" fill="#9AAEC4" stroke="#6B7F94" strokeWidth="0.8" />
      <circle cx="17.2" cy="16.1" r="1.2" fill={danger ? "#C42B1C" : "#16A34A"} />
      <rect x="5.5" y="15.3" width="6.5" height="1.6" rx="0.8" fill="#5A6D82" />
    </svg>
  );
}

export function DllIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M5.5 3.25h8l5 5v12.5h-13Z" fill="#EEF1F5" stroke="#94A3B8" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M13.5 3.25v5h5" fill="none" stroke="#94A3B8" strokeWidth="0.9" strokeLinejoin="round" />
      <circle cx="12" cy="14.5" r="2.1" fill="none" stroke="#64748B" strokeWidth="1.2" />
      <path d="M12 11.2v1.2M12 16.6v1.2M8.7 14.5h1.2M14.1 14.5h1.2M9.7 12.2l.85.85M13.45 15.95l.85.85M14.3 12.2l-.85.85M10.55 15.95l-.85.85" stroke="#64748B" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function BroomIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M19.5 4.5 11.5 12.5" />
        <path d="M9 10l5 5-2.8 4.4a1.5 1.5 0 0 1-1.9.55L4.4 17.5a1.5 1.5 0 0 1-.5-2.15Z" />
        <path d="m7.2 14.2 3.2 3.2" />
      </g>
    </svg>
  );
}

export function CloudIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M7.2 18.5h10.2a3.8 3.8 0 0 0 .7-7.53 5.5 5.5 0 0 0-10.6-1.2A4.1 4.1 0 0 0 7.2 18.5Z"
        fill="#37A4F2"
        stroke="#0F6CBD"
        strokeWidth="0.8"
      />
    </svg>
  );
}

export function GlobeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <circle cx="12" cy="12" r="8.75" />
        <ellipse cx="12" cy="12" rx="3.8" ry="8.75" />
        <path d="M3.6 9.5h16.8M3.6 14.5h16.8" />
      </g>
    </svg>
  );
}

export function StarIcon({ filled, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="m12 3.6 2.55 5.17 5.7.83-4.12 4.02.97 5.68L12 16.6l-5.1 2.7.97-5.68L3.75 9.6l5.7-.83Z"
        fill={filled ? "#005FB8" : "none"}
        stroke={filled ? "#005FB8" : "currentColor"}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MoreDotsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <circle cx="6" cy="12" r="1.4" fill="currentColor" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
      <circle cx="18" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function TagIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M12.6 4H19a1 1 0 0 1 1 1v6.4a1.5 1.5 0 0 1-.44 1.06l-7.1 7.1a1.5 1.5 0 0 1-2.12 0l-5.9-5.9a1.5 1.5 0 0 1 0-2.12l7.1-7.1A1.5 1.5 0 0 1 12.6 4Z" />
      </g>
      <circle cx="15.8" cy="8.2" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M12 3c.6 4.2 3.8 7.4 8 8-4.2.6-7.4 3.8-8 8-.6-4.2-3.8-7.4-8-8 4.2-.6 7.4-3.8 8-8Z"
        fill="currentColor"
      />
      <path d="M18.5 3.5c.2 1.3 1.2 2.3 2.5 2.5-1.3.2-2.3 1.2-2.5 2.5-.2-1.3-1.2-2.3-2.5-2.5 1.3-.2 2.3-1.2 2.5-2.5Z" fill="currentColor" opacity="0.7" />
    </svg>
  );
}

export function ShieldAlertIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M12 2.5 4 5.6v5.8c0 5 3.3 9.2 8 10.6 4.7-1.4 8-5.6 8-10.6V5.6Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 8v5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="16.2" r="1.1" fill="currentColor" />
    </svg>
  );
}

export function ExternalLinkIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <g {...stroke}>
        <path d="M14 5h5v5M19 5l-8.5 8.5" />
        <path d="M10.5 6.5H6.5A2 2 0 0 0 4.5 8.5v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-4" />
      </g>
    </svg>
  );
}
