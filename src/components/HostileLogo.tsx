import { useId } from "react";

/** A deceptively trustworthy four-pane logo. */
export function HostileLogo({ className }: { className?: string }) {
  const id = `hl-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="HostileOS">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3DB5F7" />
          <stop offset="0.55" stopColor="#1A86E4" />
          <stop offset="1" stopColor="#0A5FC6" />
        </linearGradient>
      </defs>
      <g fill={`url(#${id})`}>
        <rect x="0" y="0" width="47.6" height="47.6" rx="1.4" />
        <rect x="52.4" y="0" width="47.6" height="47.6" rx="1.4" />
        <rect x="0" y="52.4" width="47.6" height="47.6" rx="1.4" />
        <rect x="52.4" y="52.4" width="47.6" height="47.6" rx="1.4" />
      </g>
    </svg>
  );
}
