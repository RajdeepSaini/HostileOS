import { useEffect, useRef, useState } from "react";
import { CloseIcon, WarningIcon } from "../icons";
import { Win11Button } from "../win11/Button";

interface Prompt {
  heading: string;
  body: (title: string) => string;
  closeLabel: string;
  keepLabel: string;
  /** Which side the real "close" button sits on. */
  closeOnLeft: boolean;
  hint: string;
}

const PROMPTS: Prompt[] = [
  {
    heading: "Confirm window action",
    body: (t) => `Are you sure you do not want to refrain from closing "${t}"?`,
    closeLabel: "Yes, don't refrain",
    keepLabel: "No, keep refraining",
    closeOnLeft: true,
    hint: "“Refrain from closing” = stay open. So not refraining closes it.",
  },
  {
    heading: "Before you don't stay",
    body: (t) => `Would you prefer not to avoid keeping "${t}" open?`,
    closeLabel: "No, avoid keeping it",
    keepLabel: "Yes, don't avoid it",
    closeOnLeft: false,
    hint: "“Avoid keeping it open” = close it.",
  },
  {
    heading: "Closing verification",
    body: (t) => `Please confirm that you decline to cancel closing "${t}".`,
    closeLabel: "Decline to cancel",
    keepLabel: "Cancel the decline",
    closeOnLeft: true,
    hint: "Canceling a close keeps it open; declining that cancel closes it.",
  },
  {
    heading: "Final non-cancellation",
    body: (t) => `Should HostileOS refrain from not terminating "${t}"?`,
    closeLabel: "Yes, refrain from not",
    keepLabel: "No, don't refrain",
    closeOnLeft: false,
    hint: "“Not terminating” = staying open. Refrain from that to close.",
  },
  {
    heading: "Wait — check your grammar",
    body: (t) => `Are you unwilling to continue not closing "${t}"?`,
    closeLabel: "Yes, I'm unwilling",
    keepLabel: "No, I'm willing",
    closeOnLeft: true,
    hint: "Being unwilling to keep it open means you want to close it.",
  },
];

interface Props {
  windowTitle: string;
  attemptIndex: number;
  failedAttempts: number;
  onConfirmClose: () => void;
  onKeepOpen: (reason: "button" | "dismiss") => void;
}

/**
 * Windows 11 ContentDialog with deceptive dual-negative phrasing.
 * The accent button (and default focus) always keeps the window open,
 * while the logically correct standard button genuinely closes it.
 */
export function HostileCloseDialog({
  windowTitle,
  attemptIndex,
  failedAttempts,
  onConfirmClose,
  onKeepOpen,
}: Props) {
  const [dontNotAsk, setDontNotAsk] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  const prompt = PROMPTS[attemptIndex % PROMPTS.length];

  useEffect(() => {
    keepRef.current?.focus();
  }, [attemptIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onKeepOpen("dismiss");
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onKeepOpen]);

  const closeBtn = (
    <Win11Button key="close" onClick={onConfirmClose} className="min-w-0">
      {prompt.closeLabel}
    </Win11Button>
  );

  const keepBtn = (
    <Win11Button key="keep" ref={keepRef} variant="accent" onClick={() => onKeepOpen("button")} className="min-w-0">
      {prompt.keepLabel}
    </Win11Button>
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 font-sans">
      <div className="absolute inset-0 animate-smoke-in bg-black/30" onClick={() => onKeepOpen("dismiss")} />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="hostile-close-title"
        aria-describedby="hostile-close-body"
        className="relative w-full max-w-[468px] animate-dialog-in overflow-hidden rounded-lg border border-black/10 bg-white text-black/90 shadow-[0_32px_64px_rgba(0,0,0,0.3),0_2px_21px_rgba(0,0,0,0.22)]"
      >
        {/* Subtle dialog close (naturally keeps the window open) */}
        <button
          type="button"
          aria-label="Dismiss dialog"
          onClick={() => onKeepOpen("dismiss")}
          className="absolute right-1.5 top-1.5 flex h-7 w-9 items-center justify-center rounded-[4px] text-black/60 transition-colors duration-[83ms] hover:bg-[#C42B1C] hover:text-white"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>

        <div className="px-6 pb-5 pt-6">
          <div className="flex items-center gap-2.5 pr-8">
            <WarningIcon className="h-5 w-5 shrink-0" />
            <h2 id="hostile-close-title" className="font-display text-[19px] font-semibold leading-6">
              {prompt.heading}
            </h2>
          </div>

          <p id="hostile-close-body" className="mt-3 text-[14px] leading-5 text-black/85">
            {prompt.body(windowTitle)}
          </p>

          <p className="mt-2 text-[12px] leading-4 text-black/50">
            Unsaved progress will probably be judged, then discarded.
          </p>

          {failedAttempts >= 2 && (
            <p className="mt-3 rounded-[4px] border border-[#005FB8]/20 bg-[#005FB8]/[0.06] px-3 py-2 text-[12px] leading-4 text-[#004A8F]">
              Grammar hint: {prompt.hint}
            </p>
          )}

          <label className="mt-4 inline-flex select-none items-center gap-2.5 text-[13px] leading-5 text-black/80">
            <span className="relative inline-flex h-[18px] w-[18px] shrink-0">
              <input
                type="checkbox"
                checked={dontNotAsk}
                onChange={(e) => setDontNotAsk(e.target.checked)}
                className="peer h-[18px] w-[18px] appearance-none rounded-[4px] border border-black/45 bg-black/[0.02] outline-none transition-colors hover:bg-black/[0.05] checked:border-[#005FB8] checked:bg-[#005FB8] checked:hover:bg-[#1A6DBE]"
              />
              <svg
                viewBox="0 0 12 12"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 m-auto h-3 w-3 text-white opacity-0 peer-checked:opacity-100"
              >
                <path
                  d="M2.4 6.3 4.8 8.6 9.6 3.6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            Don't not ask me again
          </label>
          {dontNotAsk && (
            <p className="mt-1 animate-fade-in text-[11px] leading-4 text-black/50">
              Noted. We will definitely ask you again.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-black/[0.06] bg-[#F3F3F3] p-5">
          {prompt.closeOnLeft ? [closeBtn, keepBtn] : [keepBtn, closeBtn]}
        </div>
      </div>
    </div>
  );
}
