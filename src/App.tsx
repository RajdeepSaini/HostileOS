import { useCallback, useEffect, useState } from "react";
import { BlueScreen } from "./components/BlueScreen";
import { BootSequence } from "./components/BootSequence";
import { Desktop } from "./components/Desktop";
import { LoginScreen } from "./components/LoginScreen";
import { ArrowRightIcon } from "./components/icons";

type Stage = "boot" | "bsod" | "restarting" | "login" | "desktop";

/** Deep links for testing: #bsod, #lock, #desktop */
function initialStage(): Stage {
  const hash = window.location.hash.replace("#", "");
  if (hash === "bsod" || hash === "desktop") return hash;
  if (hash === "lock") return "login";
  return "boot";
}

export default function App() {
  const [stage, setStage] = useState<Stage>(initialStage);
  const [run, setRun] = useState(0);

  /** Jump to a stage with a fresh mount (new random detach order, new stop code…). */
  const goTo = useCallback((next: Stage) => {
    setStage(next);
    setRun((n) => n + 1);
  }, []);

  const handleBootComplete = useCallback(() => setStage("bsod"), []);
  const handleConfirmed = useCallback(() => setStage("restarting"), []);
  const handleSignedIn = useCallback(() => setStage("desktop"), []);
  const replay = useCallback(() => goTo("boot"), [goTo]);
  const lock = useCallback(() => goTo("login"), [goTo]);
  const skipToDesktop = useCallback(() => goTo("desktop"), [goTo]);

  // Tester shortcuts: Shift+R replay · Shift+B blue screen · Shift+L lock screen · Shift+D desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const key = e.key.toLowerCase();
      if (key === "r") goTo("boot");
      else if (key === "b") goTo("bsod");
      else if (key === "l") goTo("login");
      else if (key === "d" && stage !== "desktop") goTo("desktop");
    };
    const onHash = () => goTo(initialStage());
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("hashchange", onHash);
    };
  }, [goTo, stage]);

  // After the BSOD: a beat of black, then the lock screen fades in.
  useEffect(() => {
    if (stage !== "restarting") return;
    const id = window.setTimeout(() => setStage("login"), 1200);
    return () => window.clearTimeout(id);
  }, [stage]);

  return (
    <div className="fixed inset-0 bg-black">
      {stage === "boot" && <BootSequence key={`boot-${run}`} onComplete={handleBootComplete} />}
      {stage === "bsod" && <BlueScreen key={`bsod-${run}`} onConfirmed={handleConfirmed} />}
      {stage === "login" && <LoginScreen key={`login-${run}`} onSignedIn={handleSignedIn} />}
      {stage === "desktop" && <Desktop key={`desktop-${run}`} onRestart={replay} onLock={lock} />}

      {stage !== "desktop" && (
        <button
          type="button"
          onClick={skipToDesktop}
          title="Skip to desktop (Shift+D)"
          className="fixed right-4 top-4 z-[70] inline-flex h-8 cursor-default select-none items-center gap-1.5 rounded-[4px] border border-white/20 bg-[#1F1F1F]/65 px-3 font-sans text-[12.5px] leading-4 text-white/85 shadow-[0_4px_16px_rgba(0,0,0,0.28)] outline-none backdrop-blur-md transition-colors duration-150 hover:border-white/35 hover:bg-[#1F1F1F]/85 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60CDFF] active:bg-[#1F1F1F]/95"
        >
          <span>Skip to desktop</span>
          <ArrowRightIcon className="h-3.5 w-3.5 opacity-80" />
        </button>
      )}
    </div>
  );
}
