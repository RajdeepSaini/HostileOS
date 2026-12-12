import { useEffect, useState } from "react";
import { Win11Button } from "../win11/Button";
import { UacShieldIcon } from "../icons";
import { cn } from "../../utils/cn";

interface Props {
  onContinue: () => void;
}

/** The "work" HostileOS performs to protect the password it just demanded 3×. */
const TASKS = [
  "Verifying your password",
  "Verifying your password again",
  "Verifying your password a third time",
  "Encrypting your password",
  "Deleting our copy of your password",
  "Writing it on a sticky note",
  "Attaching the sticky note to the monitor",
  "Discarding the sticky note (securely, face up)",
];

const PROMISES = [
  {
    title: "We never store your password",
    body: "It is kept only in memory, on a sticky note, and in this sentence.",
  },
  {
    title: "We will never ask for it again",
    body: "Starting in approximately four seconds.",
  },
  {
    title: "Your data stays yours",
    body: "It also stays with us. Both things are true at once.",
  },
];

/** A serene, deeply trustworthy Microsoft-style privacy page. */
export function PrivacyPayoff({ onContinue }: Props) {
  const [done, setDone] = useState(0);
  const complete = done >= TASKS.length;

  useEffect(() => {
    if (complete) return;
    const id = window.setTimeout(() => setDone((d) => d + 1), done === 0 ? 420 : 330);
    return () => window.clearTimeout(id);
  }, [done, complete]);

  return (
    <div className="fixed inset-0 z-40 animate-fade-in overflow-y-auto bg-[#F7F9FC] font-sans text-[#101828]">
      {/* soft aurora */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(1100px 520px at 50% -8%, rgba(0,95,184,0.16), transparent 62%), radial-gradient(760px 420px at 88% 108%, rgba(96,205,255,0.22), transparent 60%)",
        }}
      />

      <div className="relative mx-auto flex min-h-full w-full max-w-[760px] flex-col items-center px-6 py-[clamp(40px,9vh,96px)]">
        <span
          className={cn(
            "flex h-[76px] w-[76px] items-center justify-center rounded-full bg-white shadow-[0_8px_28px_rgba(16,24,40,0.12)] transition-transform duration-500",
            complete ? "scale-100" : "scale-95",
          )}
        >
          <UacShieldIcon className="h-11 w-11" />
        </span>

        <h1 className="mt-7 text-center font-display text-[clamp(30px,5.2vw,46px)] font-semibold leading-[1.12] tracking-[-0.01em]">
          Your privacy is our priority.
        </h1>
        <p className="mt-4 max-w-[46ch] text-center text-[15px] leading-6 text-[#475467]">
          That is why we asked for your new password three separate times, in three separate windows, and watched
          carefully each time.
        </p>

        {/* The "work" */}
        <div className="mt-9 w-full rounded-xl border border-black/[0.06] bg-white/85 p-5 shadow-[0_2px_10px_rgba(16,24,40,0.05)] backdrop-blur sm:p-6">
          <div className="flex items-center justify-between text-[12px] leading-4 text-[#667085]">
            <span>Securing your account</span>
            <span className="tabular-nums">
              {Math.min(done, TASKS.length)} of {TASKS.length}
            </span>
          </div>
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-black/[0.07]">
            <div
              className="h-full rounded-full bg-[#005FB8] transition-[width] duration-300 ease-out"
              style={{ width: `${(Math.min(done, TASKS.length) / TASKS.length) * 100}%` }}
            />
          </div>

          <ul className="mt-5 space-y-2.5">
            {TASKS.map((task, i) => {
              const isDone = i < done;
              const isCurrent = i === done;
              return (
                <li
                  key={task}
                  className={cn(
                    "flex items-center gap-3 text-[14px] leading-5 transition-opacity duration-300",
                    isDone ? "opacity-100" : isCurrent ? "opacity-70" : "opacity-30",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[10px]",
                      isDone ? "bg-[#0F7B0F] text-white" : "border border-black/25 text-transparent",
                    )}
                  >
                    ✓
                  </span>
                  <span className={cn(isDone && i >= 5 && "text-[#475467]")}>{task}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* The promises */}
        <div className="mt-6 grid w-full gap-3 sm:grid-cols-3">
          {PROMISES.map((p) => (
            <div
              key={p.title}
              className="rounded-xl border border-black/[0.06] bg-white/85 p-4 shadow-[0_2px_10px_rgba(16,24,40,0.05)] backdrop-blur"
            >
              <p className="text-[13px] font-semibold leading-5">{p.title}</p>
              <p className="mt-1.5 text-[12.5px] leading-5 text-[#667085]">{p.body}</p>
            </div>
          ))}
        </div>

        <div
          className={cn(
            "mt-9 flex w-full flex-col items-center gap-3 transition-opacity duration-500",
            complete ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <Win11Button variant="accent" className="h-9 min-w-[190px] text-[15px]" onClick={onContinue}>
            Continue to sign in
          </Win11Button>
          <p className="max-w-[52ch] text-center text-[11.5px] leading-4 text-[#98A2B3]">
            By continuing you agree that your password is safe, private, and about to be requested one more time for
            reasons that remain unclear to everyone involved.
          </p>
        </div>
      </div>
    </div>
  );
}
