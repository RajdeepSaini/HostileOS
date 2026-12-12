import { useEffect, useRef } from "react";
import { Win11Button } from "../win11/Button";

/** Length of the "fix" (Never Gonna Give You Up), in seconds. */
const FIX_SECONDS = 213;

function formatDuration(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  const sec = `${s} second${s === 1 ? "" : "s"}`;
  if (m === 0) return sec;
  const min = `${m} minute${m === 1 ? "" : "s"}`;
  return s === 0 ? min : `${min} and ${sec}`;
}

interface Props {
  elapsedSeconds: number;
  dontAskAgain: boolean;
  onDontAskAgainChange: (value: boolean) => void;
  onYes: () => void;
  onNo: () => void;
}

/** Confirmation #1 — a Windows 11 ContentDialog with trust issues. */
export function ConfirmScanDialog({ elapsedSeconds, dontAskAgain, onDontAskAgainChange, onYes, onNo }: Props) {
  const noRef = useRef<HTMLButtonElement>(null);

  // The "safe" choice gets default focus. Of course it does.
  useEffect(() => {
    noRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onNo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNo]);

  const suspiciouslyLong = elapsedSeconds >= FIX_SECONDS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 font-sans">
      {/* smoke layer */}
      <div className="absolute inset-0 animate-smoke-in bg-black/30" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scan-dialog-title"
        aria-describedby="scan-dialog-body"
        className="relative w-full max-w-[468px] animate-dialog-in overflow-hidden rounded-lg border border-black/10 bg-white text-black/90 shadow-[0_32px_64px_rgba(0,0,0,0.28),0_2px_21px_rgba(0,0,0,0.22)]"
      >
        <div className="px-6 pb-6 pt-6">
          <h2 id="scan-dialog-title" className="font-display text-[20px] font-semibold leading-7">
            Did you actually scan it?
          </h2>

          <div id="scan-dialog-body" className="mt-3 space-y-3 text-[14px] leading-5">
            {suspiciouslyLong ? (
              <p>
                You've been on this screen for {formatDuration(elapsedSeconds)}, which is just long enough to have
                watched the entire fix. That's exactly what someone who didn't scan it would do.
              </p>
            ) : (
              <p>
                HostileOS couldn't verify a scan. You've been on this screen for{" "}
                <span className="font-semibold">{formatDuration(elapsedSeconds)}</span>, but the fix is 3 minutes and 33
                seconds long and can't be skipped.
              </p>
            )}
            <p>Be honest: did you scan the QR code and watch the whole fix?</p>
          </div>

          <label className="mt-5 inline-flex select-none items-center gap-2.5 text-[14px] leading-5">
            <span className="relative inline-flex h-5 w-5 shrink-0">
              <input
                type="checkbox"
                checked={dontAskAgain}
                onChange={(e) => onDontAskAgainChange(e.target.checked)}
                className="peer h-5 w-5 appearance-none rounded-[4px] border border-black/45 bg-black/[0.02] outline-none transition-colors hover:bg-black/[0.05] checked:border-[#005FB8] checked:bg-[#005FB8] checked:hover:bg-[#1A6DBE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black/90"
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
            Don't ask me again
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-black/[0.06] bg-[#F3F3F3] p-6">
          <Win11Button onClick={onYes}>Yes, I scanned it</Win11Button>
          <Win11Button ref={noRef} variant="accent" onClick={onNo}>
            No, I'll scan it now
          </Win11Button>
        </div>
      </div>
    </div>
  );
}
