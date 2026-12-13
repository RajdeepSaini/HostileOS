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
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="edge-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#37C1F0" />
          <stop offset="1" stopColor="#1C6DD0" />
        </linearGradient>
      </defs>
      <path
        d="M21.6 12.6c-.5-4.6-3.6-7.4-8-7.4-4.7 0-8.4 3.4-8.4 8 0 4.3 3.2 6.8 7.1 6.8 3.4 0 5.8-1.7 6.6-4.4-1.9 1.3-4.3 1.9-6.5 1.5-2.6-.5-3.6-2.4-3.1-4.6 1.4 1.5 3.6 2.4 6 2.4 2.8 0 5.2-1 6.3-2.3Z"
        fill="url(#edge-g)"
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
