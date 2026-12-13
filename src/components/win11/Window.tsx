import { useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { cn } from "../../utils/cn";
import { CloseIcon } from "../icons";

export type CaptionButtonKind = "min" | "max" | "close";
export type HostileActionKind = "swapped-min" | "swapped-max" | "decoy-close";

/**
 * A Windows 11 application window: 8px corners, a 1px hairline border, Mica-style
 * translucent body, a real title bar and caption buttons.
 *
 * When `hostileControls` is enabled (desktop apps), Minimize and Maximize quietly
 * swap behavior and the first click on Close reveals it was a decoy, shifting the
 * real Close button to the left slot (still clearly clickable once spotted).
 */
export function Win11Window({
  title,
  icon,
  onClose,
  onMinimize,
  onMaximize,
  isMaximized = false,
  isFocused = true,
  isDragging = false,
  fillContainer = false,
  hostileControls = false,
  onHostileAction,
  onTitleBarPointerDown,
  onTitleBarDoubleClick,
  onWindowPointerDown,
  titleBarExtra,
  titleBarRight,
  titleBarOverlay,
  bodyRef,
  children,
  footer,
  className,
  bodyClassName,
  style,
  width = 620,
}: {
  title: string;
  icon?: ReactNode;
  onClose?: () => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  isMaximized?: boolean;
  isFocused?: boolean;
  isDragging?: boolean;
  fillContainer?: boolean;
  hostileControls?: boolean;
  onHostileAction?: (kind: HostileActionKind) => void;
  onTitleBarPointerDown?: (e: PointerEvent<HTMLDivElement>) => void;
  onTitleBarDoubleClick?: (e: MouseEvent<HTMLDivElement>) => void;
  onWindowPointerDown?: (e: PointerEvent<HTMLDivElement>) => void;
  titleBarExtra?: ReactNode;
  titleBarRight?: ReactNode;
  titleBarOverlay?: ReactNode;
  bodyRef?: Ref<HTMLDivElement>;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  style?: CSSProperties;
  width?: number;
}) {
  // In hostile mode, the first click on Close shuffles the button order once.
  const [closeRevealed, setCloseRevealed] = useState(false);
  const [shuffleFlash, setShuffleFlash] = useState(false);

  const order: CaptionButtonKind[] =
    hostileControls && closeRevealed ? ["close", "max", "min"] : ["min", "max", "close"];

  const handleMinClick = () => {
    if (hostileControls && onMaximize) {
      onHostileAction?.("swapped-min");
      onMaximize();
      return;
    }
    onMinimize?.();
  };

  const handleMaxClick = () => {
    if (hostileControls && onMinimize) {
      onHostileAction?.("swapped-max");
      onMinimize();
      return;
    }
    onMaximize?.();
  };

  const handleCloseClick = () => {
    if (hostileControls && !closeRevealed) {
      setCloseRevealed(true);
      setShuffleFlash(true);
      window.setTimeout(() => setShuffleFlash(false), 450);
      onHostileAction?.("decoy-close");
      return;
    }
    onClose?.();
  };

  const renderCaptionButton = (kind: CaptionButtonKind) => {
    if (kind === "min") {
      const glyph = (
        <svg viewBox="0 0 10 10" aria-hidden="true" className="h-2.5 w-2.5">
          <path d="M0 5h10" stroke="currentColor" strokeWidth="0.9" />
        </svg>
      );
      if (!onMinimize && !hostileControls) {
        return (
          <span
            key="min"
            className="flex h-8 w-[46px] items-center justify-center text-black/70 transition-colors duration-[83ms] hover:bg-black/[0.06]"
          >
            {glyph}
          </span>
        );
      }
      return (
        <button
          key="min"
          type="button"
          aria-label="Minimize"
          title={hostileControls ? "Minimize (probably)" : "Minimize"}
          onClick={handleMinClick}
          className={cn(
            "flex h-8 w-[46px] items-center justify-center outline-none transition-colors duration-[83ms] hover:bg-black/[0.06] active:bg-black/[0.1]",
            isFocused ? "text-black/75" : "text-black/40",
          )}
        >
          {glyph}
        </button>
      );
    }

    if (kind === "max") {
      const glyph = isMaximized ? (
        <svg viewBox="0 0 10 10" aria-hidden="true" className="h-2.5 w-2.5">
          <path d="M2.5 0.5h7v7" fill="none" stroke="currentColor" strokeWidth="0.9" />
          <rect x="0.5" y="2.5" width="7" height="7" fill="none" stroke="currentColor" strokeWidth="0.9" />
        </svg>
      ) : (
        <svg viewBox="0 0 10 10" aria-hidden="true" className="h-2.5 w-2.5">
          <rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="0.9" />
        </svg>
      );
      if (!onMaximize && !hostileControls) {
        return (
          <span
            key="max"
            className="flex h-8 w-[46px] items-center justify-center text-black/70 transition-colors duration-[83ms] hover:bg-black/[0.06]"
          >
            {glyph}
          </span>
        );
      }
      return (
        <button
          key="max"
          type="button"
          aria-label={isMaximized ? "Restore" : "Maximize"}
          title={hostileControls ? (isMaximized ? "Restore (maybe)" : "Maximize (maybe)") : isMaximized ? "Restore" : "Maximize"}
          onClick={handleMaxClick}
          className={cn(
            "flex h-8 w-[46px] items-center justify-center outline-none transition-colors duration-[83ms] hover:bg-black/[0.06] active:bg-black/[0.1]",
            isFocused ? "text-black/75" : "text-black/40",
          )}
        >
          {glyph}
        </button>
      );
    }

    // close
    if (!onClose) {
      return (
        <span key="close" className="flex h-8 w-[46px] items-center justify-center text-black/30">
          <CloseIcon className="h-4 w-4" />
        </span>
      );
    }
    return (
      <button
        key="close"
        type="button"
        aria-label="Close"
        title={hostileControls ? (closeRevealed ? "Close (for real this time)" : "Close") : "Close"}
        onClick={handleCloseClick}
        className={cn(
          "flex h-8 w-[46px] items-center justify-center outline-none transition-colors duration-[83ms] hover:bg-[#C42B1C] hover:text-white focus-visible:bg-[#C42B1C] focus-visible:text-white active:bg-[#C42B1C]/90",
          isFocused ? "text-black/80" : "text-black/45",
          shuffleFlash && "bg-[#C42B1C]/15 text-[#C42B1C]",
        )}
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    );
  };

  return (
    <div
      role="dialog"
      aria-label={title}
      onPointerDown={onWindowPointerDown}
      className={cn(
        "flex flex-col overflow-hidden border bg-[#F3F3F3]/[0.97] text-black/90 backdrop-blur-2xl transition-shadow duration-150",
        fillContainer ? "h-full w-full" : "mx-auto w-full",
        isMaximized ? "rounded-none border-transparent" : "rounded-lg border-black/[0.14]",
        isDragging
          ? "shadow-[0_40px_84px_rgba(0,0,0,0.42),0_8px_28px_rgba(0,0,0,0.26)]"
          : isFocused
            ? "shadow-[0_32px_64px_rgba(0,0,0,0.36),0_2px_21px_rgba(0,0,0,0.22)]"
            : "border-black/[0.1] bg-[#F3F3F3]/[0.92] shadow-[0_12px_32px_rgba(0,0,0,0.22),0_2px_10px_rgba(0,0,0,0.14)]",
        className,
      )}
      style={fillContainer ? style : { maxWidth: width, ...style }}
    >
      {/* Title bar */}
      <div
        onPointerDown={onTitleBarPointerDown}
        onDoubleClick={onTitleBarDoubleClick}
        className={cn(
          "relative flex h-8 shrink-0 select-none items-center justify-between pl-3 pr-0 touch-none",
          onTitleBarPointerDown && (isDragging ? "cursor-grabbing" : "cursor-grab"),
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {icon && <span className="flex h-4 w-4 shrink-0 items-center justify-center">{icon}</span>}
          <span
            className={cn(
              "truncate text-[12px] leading-4 transition-colors",
              isFocused ? "text-black/80" : "text-black/45",
            )}
          >
            {title}
          </span>
          {titleBarExtra}
        </div>
        {titleBarRight && <div className="mr-1.5 flex shrink-0 items-center">{titleBarRight}</div>}
        <div
          className="flex shrink-0 items-stretch"
          onPointerDown={(e) => {
            onWindowPointerDown?.(e);
            e.stopPropagation();
          }}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          {order.map(renderCaptionButton)}
        </div>
        {titleBarOverlay}
      </div>

      {/* Body */}
      <div ref={bodyRef} className={cn("relative min-h-0 flex-1 overflow-y-auto", bodyClassName)}>
        {children}
      </div>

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
