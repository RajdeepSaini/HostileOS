import { useEffect, useRef, useState, type FormEvent } from "react";
import wallpaper from "../assets/wallpaper.jpg";
import { cn } from "../utils/cn";
import { MathQuiz } from "./login/MathQuiz";
import { PasswordChecks } from "./login/PasswordChecks";
import { PrivacyPayoff } from "./login/PrivacyPayoff";
import { ResetPassword } from "./login/ResetPassword";
import { AccessibilityIcon, ArrowRightIcon, BatteryIcon, LockIcon, PersonGlyph, WifiIcon } from "./icons";

type View = "lock" | "password" | "questions" | "reset" | "checks" | "privacy";

const USER = "HostileOS User";

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });

interface Props {
  onSignedIn: () => void;
}

/**
 * The HostileOS sign-in experience: a lock screen, a password that is always wrong,
 * math security questions, a blind password reset, three very different confirmations,
 * and one very small victory.
 */
export function LoginScreen({ onSignedIn }: Props) {
  const [view, setView] = useState<View>("lock");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<"wrong" | "joke" | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [createdPassword, setCreatedPassword] = useState<string | null>(null);
  const [pendingPassword, setPendingPassword] = useState<string | null>(null);
  const [checkIndex, setCheckIndex] = useState(0);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const now = useNow();

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  const time = timeFmt
    .formatToParts(now)
    .filter((p) => p.type !== "dayPeriod")
    .map((p) => p.value)
    .join("")
    .trim();
  const date = dateFmt.format(now);

  /* Lock screen: any key or click opens the sign-in screen. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["Shift", "Control", "Alt", "Meta", "CapsLock", "Tab"].includes(e.key)) return;
      if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      if (view !== "lock") return;
      if ((e.target as HTMLElement | null)?.closest?.("button")) return;
      e.preventDefault();
      setView("password");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  useEffect(() => {
    if (view !== "password") return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 220);
    return () => window.clearTimeout(id);
  }, [view]);

  const showToast = (message: string) => {
    setToast(message);
    later(() => setToast(null), 2800);
  };

  const submitPassword = (e: FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError("Password is empty.");
      return;
    }

    if (createdPassword && password === createdPassword) {
      // The panic. Then the joke.
      setFlash("wrong");
      setError("Wrong password, try again.");
      setPassword("");
      later(() => {
        setFlash("joke");
        setError("Just kidding. Got'em.");
      }, 1500);
      later(() => onSignedIn(), 3000);
      return;
    }

    setAttempts((a) => a + 1);
    setError("That password is incorrect. Try again.");
    setPassword("");
  };

  const startQuestions = () => {
    setError(null);
    setView("questions");
  };

  const startReset = () => {
    setError(null);
    setResetNotice(null);
    setResetKey((k) => k + 1);
    setView("reset");
  };

  const handleReset = (newPassword: string) => {
    setPendingPassword(newPassword);
    setCheckIndex(0);
    setView("checks");
  };

  const handleCheckFailure = () => {
    // Zero tolerance: wipe absolutely everything and start over.
    setPendingPassword(null);
    setCreatedPassword(null);
    setCheckIndex(0);
    setResetKey((k) => k + 1);
    setResetNotice(
      "That didn't match the password you created moments ago. For your protection, everything has been erased. Begin again.",
    );
    setView("reset");
  };

  const handleCheckPassed = () => {
    if (checkIndex >= 2) {
      setCreatedPassword(pendingPassword);
      setPendingPassword(null);
      setView("privacy");
    } else {
      setCheckIndex((i) => i + 1);
    }
  };

  /* ───────────────────────── Lock screen ───────────────────────── */

  if (view === "lock") {
    return (
      <div className="fixed inset-0 animate-fade-in-slow select-none overflow-hidden bg-black font-sans text-white">
        <img src={wallpaper} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/[0.08]" />

        <button
          type="button"
          onClick={() => setView("password")}
          className="absolute inset-0 cursor-default"
          aria-label="Sign in"
        />

        <div className="pointer-events-none absolute inset-x-0 top-[10.5vh] text-center [text-shadow:0_1px_14px_rgba(0,0,40,0.18)]">
          <div className="font-display text-[clamp(76px,9.2vw,148px)] font-semibold leading-none tracking-[-0.01em] tabular-nums">
            {time}
          </div>
          <div className="mt-[clamp(8px,1.4vh,16px)] font-display text-[clamp(18px,1.95vw,30px)] font-semibold">
            {date}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-[7.5vh] text-center text-[13px] text-white/85">
          Click or press any key to sign in
        </div>

        <div className="pointer-events-none absolute bottom-6 right-7 flex items-center gap-5 text-white/95">
          <WifiIcon className="h-5 w-5" />
          <AccessibilityIcon className="h-5 w-5" />
          <BatteryIcon className="h-5 w-5" />
        </div>
      </div>
    );
  }

  /* ───────────────── Sign-in and recovery surfaces ───────────────── */

  const isSignIn = view === "password";

  return (
    <div className="fixed inset-0 animate-fade-in-slow select-none overflow-y-auto bg-black font-sans text-white">
      <img
        src={wallpaper}
        alt=""
        draggable={false}
        className="fixed inset-0 h-full w-full scale-110 object-cover blur-[30px]"
      />
      <div className="fixed inset-0 bg-black/40" />

      <div className="relative flex min-h-full flex-col items-center justify-center px-4 py-10">
        {isSignIn && (
          <div key="signin" className="flex animate-rise-in flex-col items-center">
            <div className="flex h-[clamp(112px,17vh,172px)] w-[clamp(112px,17vh,172px)] items-center justify-center rounded-full bg-white/20 text-white/90 ring-1 ring-white/15 backdrop-blur">
              <PersonGlyph className="h-[56%] w-[56%]" />
            </div>
            <div className="mt-5 font-display text-[28px] font-semibold leading-9">{USER}</div>

            <form onSubmit={submitPassword} className="mt-6 w-[296px] max-w-full">
              <div className="relative">
                <input
                  ref={inputRef}
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Password"
                  aria-label="Password"
                  className="h-9 w-full select-text rounded-[4px] border border-white/15 border-b-white/60 bg-black/35 pl-3 pr-10 text-[14px] text-white outline-none backdrop-blur-xl transition-colors placeholder:text-white/70 focus:border-b-2 focus:border-b-[#60CDFF] focus:bg-black/50"
                />
                <button
                  type="submit"
                  aria-label="Sign in"
                  className="absolute right-1 top-1/2 flex h-7 w-8 -translate-y-1/2 items-center justify-center rounded-[4px] text-white/90 hover:bg-white/10"
                >
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2 min-h-[34px]">
                {error && (
                  <p
                    className={cn(
                      "animate-fade-in text-[13px] leading-[17px]",
                      flash === "joke"
                        ? "font-semibold text-[#7BE495]"
                        : flash === "wrong"
                          ? "text-[#FF9B9B]"
                          : "text-[#FFB4AB]",
                    )}
                  >
                    {error}
                  </p>
                )}
              </div>

              {attempts > 0 && (
                <button
                  type="button"
                  onClick={startQuestions}
                  className="-mt-1 block animate-fade-in text-[13px] text-white/90 underline-offset-2 hover:underline"
                >
                  Forgot password?
                </button>
              )}

              <div className="relative mt-3">
                <button
                  type="button"
                  onClick={() => setOptionsOpen((v) => !v)}
                  className="text-[13px] text-white/90 underline-offset-2 hover:underline"
                >
                  Sign-in options
                </button>
                {optionsOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close"
                      onClick={() => setOptionsOpen(false)}
                      className="fixed inset-0 z-10 cursor-default"
                    />
                    <div className="absolute left-0 top-6 z-20 w-60 animate-rise-in overflow-hidden rounded-lg border border-white/10 bg-[#2B2B2B]/90 p-1 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
                      {["Password", "Picture password", "Security key"].map((opt, i) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setOptionsOpen(false);
                            if (i !== 0) showToast(`${opt} is not available on HostileOS.`);
                          }}
                          className="flex h-9 w-full items-center justify-between rounded-[4px] px-3 text-left text-[13px] hover:bg-white/[0.08]"
                        >
                          {opt}
                          {i === 0 && <span className="text-white/50">✓</span>}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </form>
          </div>
        )}

        {view === "questions" && (
          <div key="questions" className="w-full animate-rise-in">
            <MathQuiz onExit={() => setView("password")} onTryAnotherWay={startReset} />
          </div>
        )}

        {view === "reset" && (
          <div key={`reset-${resetKey}`} className="w-full animate-rise-in">
            <ResetPassword onExit={() => setView("password")} onReset={handleReset} notice={resetNotice} />
          </div>
        )}

        {view === "privacy" && <PrivacyPayoff onContinue={() => setView("password")} />}
      </div>

      {/* The three checks render as their own full-screen surfaces. */}
      {view === "checks" && pendingPassword !== null && (
        <PasswordChecks
          key={`check-${checkIndex}-${resetKey}`}
          password={pendingPassword}
          index={checkIndex}
          onPass={handleCheckPassed}
          onFail={handleCheckFailure}
        />
      )}

      {/* Bottom-right system furniture (hidden behind full-screen takeovers) */}
      {view !== "checks" && view !== "privacy" && (
        <div className="pointer-events-none fixed bottom-6 right-7 flex items-center gap-5 text-white/90">
          <WifiIcon className="h-5 w-5" />
          <AccessibilityIcon className="h-5 w-5" />
          <BatteryIcon className="h-5 w-5" />
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
          <div className="animate-rise-in rounded-lg border border-white/10 bg-[#2B2B2B]/90 px-4 py-3 text-[13px] text-white shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
            <span className="flex items-center gap-2">
              <LockIcon className="h-4 w-4 text-white/70" />
              {toast}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
