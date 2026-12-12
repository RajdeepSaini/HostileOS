import { useCallback, useEffect, useState } from "react";
import { BlueScreen } from "./components/BlueScreen";
import { BootSequence } from "./components/BootSequence";
import { Desktop } from "./components/Desktop";
import { LoginScreen } from "./components/LoginScreen";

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

  // Tester shortcuts: Shift+R replay · Shift+B blue screen · Shift+L lock screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const key = e.key.toLowerCase();
      if (key === "r") goTo("boot");
      else if (key === "b") goTo("bsod");
      else if (key === "l") goTo("login");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo]);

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
    </div>
  );
}
