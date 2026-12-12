import { useEffect, useState } from "react";
import { Win11Button } from "../win11/Button";
import { TextField } from "../win11/Field";
import { CloseIcon, LockIcon, UacShieldIcon } from "../icons";

interface Props {
  /** The password that must be re-typed exactly. */
  password: string;
  /** Which of the three checks to show (0, 1 or 2). */
  index: number;
  /** This check passed. */
  onPass: () => void;
  /** A check failed — wipe everything, start over. */
  onFail: () => void;
}

/**
 * Three separate, entirely unnecessary confirmations — each deliberately built
 * on a different Windows surface so nobody can autopilot through them.
 */
export function PasswordChecks({ password, index, onPass, onFail }: Props) {
  if (index === 0) return <CheckDialog password={password} onPass={onPass} onFail={onFail} />;
  if (index === 1) return <CheckUac password={password} onPass={onPass} onFail={onFail} />;
  return <CheckTakeover password={password} onPass={onPass} onFail={onFail} />;
}

/* ------------------------------------------------------------------ */
/* 1 — A plain Windows 11 content dialog. Familiar. Suspiciously easy. */
/* ------------------------------------------------------------------ */

function CheckDialog({ password, onPass, onFail }: Omit<Props, "index">) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => (value === password ? onPass() : onFail());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 font-sans">
      <div className="absolute inset-0 animate-smoke-in bg-black/30" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="check1-title"
        className="relative w-full max-w-[468px] animate-dialog-in overflow-hidden rounded-lg border border-black/10 bg-white text-black/90 shadow-[0_32px_64px_rgba(0,0,0,0.28),0_2px_21px_rgba(0,0,0,0.22)]"
      >
        <div className="px-6 pb-6 pt-6">
          <div className="flex items-center gap-2 text-[12px] leading-4 text-black/55">
            <LockIcon className="h-3.5 w-3.5" />
            Step 1 of 3
          </div>
          <h2 id="check1-title" className="mt-2 font-display text-[20px] font-semibold leading-7">
            Type your new password again
          </h2>
          <p className="mt-3 text-[14px] leading-5">
            To make sure you know what you're typing, please re-enter the password you just created.
          </p>
          <div className="mt-5">
            <TextField
              label="Password"
              type="password"
              value={value}
              onChange={(v) => {
                setValue(v);
                if (error) setError(null);
              }}
              error={error}
              placeholder="Re-enter your new password"
              autoComplete="off"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
              }}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-black/[0.06] bg-[#F3F3F3] p-6">
          <Win11Button onClick={onFail}>Cancel</Win11Button>
          <Win11Button variant="accent" onClick={submit}>
            Verify
          </Win11Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2 — User Account Control. Dark secure desktop, shield, expander.    */
/* ------------------------------------------------------------------ */

function CheckUac({ password, onPass, onFail }: Omit<Props, "index">) {
  const [value, setValue] = useState("");
  const [details, setDetails] = useState(false);

  const submit = () => (value === password ? onPass() : onFail());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 font-sans">
      <div className="absolute inset-0 animate-smoke-in bg-black/60" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="check2-title"
        className="relative w-full max-w-[470px] animate-dialog-in overflow-hidden rounded-lg border border-black/10 bg-white text-black/90 shadow-[0_32px_64px_rgba(0,0,0,0.36),0_2px_21px_rgba(0,0,0,0.24)]"
      >
        <div className="flex items-center justify-between pl-4 pr-1 pt-1">
          <div className="flex items-center gap-2 pt-1 text-[12px] leading-4 text-black/75">
            <UacShieldIcon className="h-4 w-4" />
            User Account Control
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onFail}
            className="flex h-8 w-11 items-center justify-center rounded-[4px] text-black/80 transition-colors duration-[83ms] hover:bg-[#C42B1C] hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 pb-6 pt-3">
          <h2 id="check2-title" className="font-display text-[20px] font-semibold leading-7">
            Do you want to allow HostileOS to remember this password?
          </h2>
          <p className="mt-2 text-[14px] leading-5 text-black/60">
            Step 2 of 3 — a different dialog, on purpose. Prove it by typing the password again.
          </p>

          <div className="mt-5 text-[14px] leading-6">
            <p>Verified publisher: Unknown</p>
            <p>File origin: The last thirty seconds</p>
          </div>

          <div className="mt-4">
            <TextField
              label="Password"
              type="password"
              value={value}
              onChange={setValue}
              placeholder="Your new password"
              autoComplete="off"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
              }}
            />
          </div>

          <button
            type="button"
            onClick={() => setDetails((v) => !v)}
            className="mt-3 cursor-pointer text-[14px] leading-5 text-[#005FB8] hover:underline"
          >
            {details ? "Hide details" : "Show more details"}
          </button>
          {details && (
            <p className="mt-2 animate-fade-in rounded-[4px] bg-black/[0.035] px-3 py-2 text-[13px] leading-5 text-black/70">
              Impact: your password will be committed to memory for approximately eleven more seconds, then discarded
              and requested again.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-black/[0.06] bg-[#F3F3F3] p-6">
          <Win11Button variant="accent" onClick={submit}>
            Yes
          </Win11Button>
          <Win11Button onClick={onFail}>No</Win11Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3 — A full-screen setup takeover. Nothing like the previous two.    */
/* ------------------------------------------------------------------ */

function CheckTakeover({ password, onPass, onFail }: Omit<Props, "index">) {
  const [value, setValue] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [seconds, setSeconds] = useState(20);
  const [round, setRound] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSeconds((s) => {
        if (s > 1) return s - 1;
        setRound((r) => r + 1);
        return 20;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const submit = () => (value === password ? onPass() : onFail());

  const timerCopy = [
    "This screen will wait for you.",
    "This screen will keep waiting for you.",
    "This screen has nowhere else to be.",
    "This screen has cancelled its other meetings.",
  ][Math.min(round, 3)];

  return (
    <div className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-[#F3F3F3] font-sans text-black/90">
      {/* header strip */}
      <div className="flex shrink-0 items-center justify-between border-b border-black/[0.07] bg-white/70 px-6 py-3">
        <span className="text-[12px] leading-4 text-black/55">HostileOS Setup — final verification</span>
        <span className="text-[12px] tabular-nums leading-4 text-black/55">
          Step 3 of 3 · {seconds}s
        </span>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6 py-8">
        <div className="w-full max-w-[560px]">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#005FB8]/10">
            <UacShieldIcon className="h-7 w-7" />
          </span>

          <h2 className="mt-5 font-display text-[clamp(26px,4vw,34px)] font-semibold leading-[1.2]">
            Last one. We promise.
          </h2>
          <p className="mt-3 text-[15px] leading-6 text-black/65">
            This password unlocks the desktop, so we need to be certain it is really yours. Type it one final time —
            the same one, exactly, with the same enthusiasm.
          </p>
          <p className="mt-2 text-[13px] leading-5 text-black/45">{timerCopy}</p>

          <div className="mt-7 rounded-lg border border-black/[0.07] bg-white p-6 shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
            <TextField
              label="New password"
              type="password"
              value={value}
              onChange={setValue}
              placeholder="The password you created a moment ago"
              autoComplete="off"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && acknowledged) submit();
              }}
            />

            <label className="mt-5 flex select-none items-start gap-3 text-[13px] leading-5">
              <span className="relative mt-0.5 inline-flex h-5 w-5 shrink-0">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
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
              I confirm that I have read this screen, which is different from the last two screens.
            </label>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <Win11Button onClick={onFail}>Start over</Win11Button>
              <Win11Button variant="accent" disabled={!acknowledged} onClick={submit}>
                Finish
              </Win11Button>
            </div>
          </div>

          <p className="mt-4 text-[12px] leading-4 text-black/40">
            Getting this wrong sends you back to the beginning with every field emptied. We are not bluffing.
          </p>
        </div>
      </div>
    </div>
  );
}
