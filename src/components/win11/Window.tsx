import type { ReactNode } from "react";
import { cn } from "../../utils/cn";
import { CloseIcon } from "../icons";

/**
 * A Windows 11 application window: 8px corners, a 1px hairline border, Mica-style
 * translucent body, a real title bar and caption buttons.
 */
export function Win11Window({
  title,
  icon,
  onClose,
  children,
  footer,
  className,
  bodyClassName,
  width = 620,
}: {
  title: string;
  icon?: ReactNode;
  onClose?: () => void;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  width?: number;
}) {
  return (
    <div
      role="dialog"
      aria-label={title}
      className={cn(
        "mx-auto flex w-full flex-col overflow-hidden rounded-lg border border-black/[0.14] bg-[#F3F3F3]/[0.97] text-black/90",
        "shadow-[0_32px_64px_rgba(0,0,0,0.36),0_2px_21px_rgba(0,0,0,0.22)] backdrop-blur-2xl",
        className,
      )}
      style={{ maxWidth: width }}
    >
      {/* Title bar */}
      <div className="flex h-8 shrink-0 select-none items-center justify-between pl-3 pr-0">
        <div className="flex min-w-0 items-center gap-2">
          {icon && <span className="flex h-4 w-4 shrink-0 items-center justify-center">{icon}</span>}
          <span className="truncate text-[12px] leading-4 text-black/75">{title}</span>
        </div>
        <div className="flex shrink-0 items-stretch">
          <span className="flex h-8 w-[46px] items-center justify-center text-black/70 transition-colors duration-[83ms] hover:bg-black/[0.06]">
            <svg viewBox="0 0 10 10" aria-hidden="true" className="h-2.5 w-2.5">
              <path d="M0 5h10" stroke="currentColor" strokeWidth="0.9" />
            </svg>
          </span>
          <span className="flex h-8 w-[46px] items-center justify-center text-black/70 transition-colors duration-[83ms] hover:bg-black/[0.06]">
            <svg viewBox="0 0 10 10" aria-hidden="true" className="h-2.5 w-2.5">
              <rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="0.9" />
            </svg>
          </span>
          {onClose ? (
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="flex h-8 w-[46px] items-center justify-center text-black/80 outline-none transition-colors duration-[83ms] hover:bg-[#C42B1C] hover:text-white focus-visible:bg-[#C42B1C] focus-visible:text-white active:bg-[#C42B1C]/90"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          ) : (
            <span className="flex h-8 w-[46px] items-center justify-center text-black/30">
              <CloseIcon className="h-4 w-4" />
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className={cn("min-h-0 flex-1 overflow-y-auto", bodyClassName)}>{children}</div>

      {/* Footer command bar */}
      {footer && (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-black/[0.07] bg-white/70 px-6 py-4">
          {footer}
        </div>
      )}
    </div>
  );
}

/** The layered "card" rows Windows 11 Settings uses everywhere. */
export function SettingsCard({
  icon,
  title,
  description,
  children,
  className,
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-4 rounded-[4px] border border-black/[0.06] bg-white/80 px-4 py-3",
        className,
      )}
    >
      {icon && <span className="flex h-5 w-5 shrink-0 items-center justify-center text-black/80">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] leading-5">{title}</span>
        {description && <span className="mt-0.5 block text-[12px] leading-4 text-black/55">{description}</span>}
      </span>
      {children}
    </div>
  );
}
