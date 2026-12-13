import { useEffect, useRef, useState } from "react";
import { BootEngine, computeLayout, type BootLayout } from "../boot/engine";
import { HostileLogo } from "./HostileLogo";

interface Props {
  onComplete: () => void;
}

/**
 * Black boot screen: logo, the classic dot spinner (drawn on a canvas so the dots
 * can fall anywhere on screen) and the Windows 11 progress bar that is welded to
 * the lone surviving dot's effort.
 */
export function BootSequence({ onComplete }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const onCompleteRef = useRef(onComplete);

  const [layout, setLayout] = useState<BootLayout>(() => computeLayout(window.innerWidth, window.innerHeight));
  const [logoVisible, setLogoVisible] = useState(false);
  const [barVisible, setBarVisible] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [cursorVisible, setCursorVisible] = useState(false);
  const cursorTimerRef = useRef(0);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => () => window.clearTimeout(cursorTimerRef.current), []);

  const revealCursor = () => {
    setCursorVisible(true);
    window.clearTimeout(cursorTimerRef.current);
    cursorTimerRef.current = window.setTimeout(() => setCursorVisible(false), 2500);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let L = computeLayout(window.innerWidth, window.innerHeight);
    let dpr = 1;
    const engine = new BootEngine(L);
    engine.onComplete = () => onCompleteRef.current();

    const resize = () => {
      L = computeLayout(window.innerWidth, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(L.W * dpr);
      canvas.height = Math.round(L.H * dpr);
      canvas.style.width = `${L.W}px`;
      canvas.style.height = `${L.H}px`;
      engine.setLayout(L);
      setLayout(L);
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    let shownLogo = false;
    let shownBar = false;
    let shownStatus: string | null = null;
    let shownLabel = -1;
    let shownFill = -1;

    const frame = (now: number) => {
      // clamp so a backgrounded tab doesn't teleport the dots on return
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      engine.update(dt);

      // --- dots: plain, solid white. No glow, no tint, no track. ---
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, L.W, L.H);
      ctx.fillStyle = "#ffffff";
      for (const d of engine.dots) {
        if (d.alpha <= 0.002) continue;
        ctx.globalAlpha = d.alpha;
        ctx.beginPath();
        ctx.arc(d.x, d.y, L.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // --- DOM overlays (only touched when something actually changes) ---
      if (engine.logoVisible !== shownLogo) {
        shownLogo = engine.logoVisible;
        setLogoVisible(shownLogo);
      }
      if (engine.barVisible !== shownBar) {
        shownBar = engine.barVisible;
        setBarVisible(shownBar);
      }
      const st = engine.status;
      if (st !== shownStatus) {
        shownStatus = st;
        setStatus(st);
      }
      if (engine.progress !== shownFill && fillRef.current) {
        shownFill = engine.progress;
        fillRef.current.style.width = `${shownFill}%`;
      }
      if (engine.label !== shownLabel && labelRef.current) {
        shownLabel = engine.label;
        labelRef.current.textContent = `${shownLabel}%`;
        barRef.current?.setAttribute("aria-valuenow", String(shownLabel));
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      onPointerMove={revealCursor}
      className={`fixed inset-0 select-none overflow-hidden bg-black ${cursorVisible ? "cursor-default" : "cursor-none"}`}
    >
      {/* Logo */}
      <div
        className="absolute transition-opacity duration-300 ease-out"
        style={{
          left: layout.cx - layout.logoSize / 2,
          top: layout.logoCY - layout.logoSize / 2,
          width: layout.logoSize,
          height: layout.logoSize,
          opacity: logoVisible ? 1 : 0,
        }}
      >
        <HostileLogo className="block h-full w-full" />
      </div>

      {/* Windows 11 progress bar — directly below the spinner */}
      <div
        className="absolute transition-opacity duration-500 ease-out"
        style={{
          left: layout.cx - layout.barW / 2,
          top: layout.barY,
          width: layout.barW,
          opacity: barVisible ? 1 : 0,
        }}
      >
        <div
          ref={barRef}
          role="progressbar"
          aria-label="Loading HostileOS"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          className="relative h-[3px] w-full"
        >
          {/* 1px track */}
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 rounded-full bg-white/45" />
          {/* 3px accent indicator */}
          <div ref={fillRef} className="absolute left-0 top-0 h-[3px] w-0 rounded-full bg-[#60CDFF]" />
        </div>

        <div className="mt-4 flex flex-col items-center font-sans">
          <span ref={labelRef} className="text-[clamp(14px,1.6vh,19px)] leading-[1.35] tabular-nums text-white/90">
            0%
          </span>
          <span
            key={status ?? "none"}
            className="mt-1 h-5 animate-fade-in whitespace-nowrap text-[clamp(12px,1.3vh,15px)] leading-5 text-white/60"
          >
            {status}
          </span>
        </div>
      </div>

      <canvas ref={canvasRef} className="pointer-events-none absolute left-0 top-0" />
    </div>
  );
}
