import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "../../utils/cn";
import { Win11Window, type HostileActionKind } from "../win11/Window";
import {
  computeGripParams,
  computeWindowMassBreakdown,
  TASKBAR_HEIGHT,
  type WindowInstance,
  type WindowMassBreakdown,
} from "./types";

type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const RESIZE_HANDLES: { dir: ResizeDir; className: string; cursor: string }[] = [
  { dir: "n", className: "inset-x-2 -top-1 h-2", cursor: "cursor-ns-resize" },
  { dir: "s", className: "inset-x-2 -bottom-1 h-2", cursor: "cursor-ns-resize" },
  { dir: "w", className: "inset-y-2 -left-1 w-2", cursor: "cursor-ew-resize" },
  { dir: "e", className: "inset-y-2 -right-1 w-2", cursor: "cursor-ew-resize" },
  { dir: "nw", className: "-left-1 -top-1 h-3.5 w-3.5", cursor: "cursor-nwse-resize" },
  { dir: "ne", className: "-right-1 -top-1 h-3.5 w-3.5", cursor: "cursor-nesw-resize" },
  { dir: "sw", className: "-bottom-1 -left-1 h-3.5 w-3.5", cursor: "cursor-nesw-resize" },
  { dir: "se", className: "-bottom-1 -right-1 h-3.5 w-3.5", cursor: "cursor-nwse-resize" },
];

interface Props {
  win: WindowInstance;
  icon: ReactNode;
  isFocused: boolean;
  /** When another window is being dragged/resized, shield iframes from stealing pointer events. */
  suppressBodyPointer?: boolean;
  onFocus: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onSetMaximized: (value: boolean) => void;
  onRequestClose: () => void;
  onResize: (width: number, height: number) => void;
  onHostileAction: (kind: HostileActionKind) => void;
  onDragActivityChange?: (active: boolean) => void;
  onMassChange?: (massKg: number) => void;
  /** Fired on brisk back-and-forth dragging reversals (used by InkPad to refill ink). */
  onShake?: (intensity: number) => void;
  titleBarExtra?: ReactNode;
  bodyClassName?: string;
  children: ReactNode;
}

interface PhysicsState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  dragging: boolean;
  pointerX: number;
  pointerY: number;
  prevFramePointerY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  // Grip stamina & downward drift while dragging
  gripStamina: number; // 0..1
  fatigueTime: number; // seconds spent holding at 0 stamina
  slipOffsetY: number; // accumulated downward slip in px
  lastReleaseTime: number; // performance.now() when released (for passive recovery)
  tremorPhase: number;
  // Shake detection tracking (in pointer space so shaking a heavy window feels responsive)
  lastPointerX: number;
  lastPointerY: number;
  lastMoveTime: number;
  dirX: -1 | 0 | 1;
  dirY: -1 | 0 | 1;
  swingOriginX: number;
  swingOriginY: number;
  lastShakeTime: number;
}

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

function getBounds(w: number, h: number) {
  const vw = window.innerWidth;
  const vh = Math.max(200, window.innerHeight - TASKBAR_HEIGHT);
  return {
    vw,
    vh,
    maxX: Math.max(0, vw - w),
    maxY: Math.max(0, vh - h),
  };
}

export function PhysicsWindow({
  win,
  icon,
  isFocused,
  suppressBodyPointer = false,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onSetMaximized,
  onRequestClose,
  onResize,
  onHostileAction,
  onDragActivityChange,
  onMassChange,
  onShake,
  titleBarExtra,
  bodyClassName,
  children,
}: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const tetherLineRef = useRef<SVGLineElement>(null);
  const tetherDotRef = useRef<SVGCircleElement>(null);
  const tetherSvgRef = useRef<SVGSVGElement>(null);
  const gripBarTrackRef = useRef<HTMLDivElement>(null);
  const gripBarFillRef = useRef<HTMLDivElement>(null);
  const gripChipRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const resizeCleanupRef = useRef<(() => void) | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [domStats, setDomStats] = useState({ count: 0, iframes: 0 });

  // Keep latest props & dynamic counts in refs for the RAF loop without re-subscribing.
  const sizeRef = useRef({ width: win.width, height: win.height });
  sizeRef.current = { width: win.width, height: win.height };
  const domStatsRef = useRef(domStats);
  domStatsRef.current = domStats;
  const maximizedRef = useRef(win.maximized);
  maximizedRef.current = win.maximized;
  const onShakeRef = useRef(onShake);
  onShakeRef.current = onShake;
  const onMassChangeRef = useRef(onMassChange);
  onMassChangeRef.current = onMassChange;
  const onDragActivityRef = useRef(onDragActivityChange);
  onDragActivityRef.current = onDragActivityChange;
  const lastReportedMassRef = useRef<number>(-1);

  const massBreakdown: WindowMassBreakdown = computeWindowMassBreakdown(
    win.width,
    win.height,
    domStats.count,
    domStats.iframes,
  );
  const gripInfo = computeGripParams(massBreakdown.total);

  // Notify parent when rounded mass changes noticeably (keeps InkPad status bar synced).
  useEffect(() => {
    const rounded = Math.round(massBreakdown.total * 10) / 10;
    if (rounded !== lastReportedMassRef.current) {
      lastReportedMassRef.current = rounded;
      onMassChangeRef.current?.(rounded);
    }
  }, [massBreakdown.total]);

  // Observe DOM/UI element count inside the window body so crowded views weigh more.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;

    let timer = 0;
    const measure = () => {
      timer = 0;
      const all = body.querySelectorAll("*");
      const iframes = body.querySelectorAll("iframe").length;
      const count = all.length;
      setDomStats((prev) => (prev.count === count && prev.iframes === iframes ? prev : { count, iframes }));
    };

    const schedule = () => {
      if (timer) return;
      timer = window.setTimeout(measure, 120);
    };

    measure();
    const observer = new MutationObserver(schedule);
    observer.observe(body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const stateRef = useRef<PhysicsState>({
    x: win.initialX,
    y: win.initialY,
    vx: 0,
    vy: 0,
    angle: 0,
    vAngle: 0,
    dragging: false,
    pointerX: 0,
    pointerY: 0,
    prevFramePointerY: 0,
    grabOffsetX: 0,
    grabOffsetY: 0,
    gripStamina: 1,
    fatigueTime: 0,
    slipOffsetY: 0,
    lastReleaseTime: 0,
    tremorPhase: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastMoveTime: 0,
    dirX: 0,
    dirY: 0,
    swingOriginX: 0,
    swingOriginY: 0,
    lastShakeTime: 0,
  });

  const applyTransform = useCallback((settled = false, tremorX = 0, tremorY = 0) => {
    const el = frameRef.current;
    if (!el) return;
    if (maximizedRef.current) {
      el.style.transform = "translate3d(0px, 0px, 0px)";
      return;
    }
    const s = stateRef.current;
    if (settled) {
      el.style.transform = `translate3d(${Math.round(s.x)}px, ${Math.round(s.y)}px, 0px)`;
    } else {
      el.style.transform = `translate3d(${(s.x + tremorX).toFixed(2)}px, ${(s.y + tremorY).toFixed(2)}px, 0px) rotate(${s.angle.toFixed(3)}deg)`;
    }
  }, []);

  const updateGripHud = useCallback((mass: number) => {
    const track = gripBarTrackRef.current;
    const fill = gripBarFillRef.current;
    const chip = gripChipRef.current;
    const s = stateRef.current;

    if (!s.dragging || maximizedRef.current) {
      if (track) track.style.opacity = "0";
      if (chip) chip.style.opacity = "0";
      return;
    }

    const stamina = clamp(s.gripStamina, 0, 1);
    const slipping = stamina <= 0.001;
    const straining = stamina < 0.36;
    const color = slipping ? "#C42B1C" : straining ? "#D97706" : "#005FB8";

    if (track && fill) {
      track.style.opacity = "1";
      fill.style.transform = `scaleX(${Math.max(0.015, stamina).toFixed(4)})`;
      fill.style.backgroundColor = color;
    }

    if (chip) {
      if (slipping || straining) {
        chip.style.opacity = "1";
        const anchorX = clamp(s.x + s.grabOffsetX, 90, window.innerWidth - 90);
        const anchorY = Math.max(8, s.y - 26);
        chip.style.transform = `translate3d(${anchorX.toFixed(0)}px, ${anchorY.toFixed(0)}px, 0) translateX(-50%)`;
        chip.style.borderColor = slipping ? "rgba(196,43,28,0.45)" : "rgba(217,119,6,0.4)";
        chip.style.backgroundColor = slipping ? "rgba(253,231,233,0.96)" : "rgba(255,248,230,0.96)";
        chip.style.color = slipping ? "#8E1F14" : "#8A4B00";
        const nextText = slipping
          ? mass >= 3.6
            ? `Slipping! (${mass.toFixed(1)} kg — resize smaller)`
            : `Grip slipped! (${mass.toFixed(1)} kg)`
          : `Grip ${Math.round(stamina * 100)}%`;
        if (chip.textContent !== nextText) chip.textContent = nextText;
      } else {
        chip.style.opacity = "0";
      }
    }
  }, []);

  const updateTether = useCallback(() => {
    const svg = tetherSvgRef.current;
    const line = tetherLineRef.current;
    const dot = tetherDotRef.current;
    if (!svg || !line || !dot) return;
    const s = stateRef.current;
    if (!s.dragging || maximizedRef.current) {
      svg.style.opacity = "0";
      return;
    }
    const anchorX = s.x + s.grabOffsetX;
    const anchorY = s.y + s.grabOffsetY;
    const dx = s.pointerX - anchorX;
    const dy = s.pointerY - anchorY;
    const dist = Math.hypot(dx, dy);
    if (dist < 24) {
      svg.style.opacity = "0";
      return;
    }
    const slipping = s.gripStamina <= 0.001;
    const straining = s.gripStamina < 0.36;
    const strokeColor = slipping ? "#C42B1C" : straining ? "#D97706" : "#005FB8";
    const opacity = clamp((dist - 24) / 130, 0, slipping ? 0.78 : 0.58);
    svg.style.opacity = opacity.toFixed(3);
    line.setAttribute("stroke", strokeColor);
    line.setAttribute("stroke-width", slipping ? "2" : "1.5");
    line.setAttribute("x1", anchorX.toFixed(1));
    line.setAttribute("y1", anchorY.toFixed(1));
    line.setAttribute("x2", s.pointerX.toFixed(1));
    line.setAttribute("y2", s.pointerY.toFixed(1));
    dot.setAttribute("fill", strokeColor);
    dot.setAttribute("cx", anchorX.toFixed(1));
    dot.setAttribute("cy", anchorY.toFixed(1));
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      const rawDt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;
      const dt = Math.min(rawDt, 0.032);
      const s = stateRef.current;
      const { width, height } = sizeRef.current;
      const { count: domCount, iframes } = domStatsRef.current;
      const mass = computeWindowMassBreakdown(width, height, domCount, iframes).total;
      const grip = computeGripParams(mass);
      const { maxX, maxY } = getBounds(width, height);

      if (maximizedRef.current) {
        s.vx = 0;
        s.vy = 0;
        s.angle = 0;
        s.vAngle = 0;
        applyTransform(true);
        updateTether();
        updateGripHud(mass);
        rafRef.current = null;
        return;
      }

      // Update grip stamina & downward slip once per frame before sub-stepping.
      let tremorX = 0;
      let tremorY = 0;
      if (s.dragging) {
        const liftingUp = s.pointerY < s.prevFramePointerY - 0.5;
        const drainMultiplier = liftingUp ? 1.28 : 1.0;
        s.prevFramePointerY = s.pointerY;

        if (s.gripStamina > 0) {
          s.gripStamina = Math.max(0, s.gripStamina - (dt * drainMultiplier) / grip.maxHoldSec);
        } else {
          s.fatigueTime += dt;
          // Smooth ramp-in over 0.5s, then gentle extra fatigue up to 1.4x speed.
          const ramp = clamp(s.fatigueTime / 0.5, 0.15, 1.0);
          const extraFatigue = 1 + clamp((s.fatigueTime - 1.2) * 0.12, 0, 0.4);
          s.slipOffsetY += grip.driftSpeed * ramp * extraFatigue * dt;

          // Cap slip just past the taskbar floor so the window rests naturally without infinite debt.
          const baseSag = mass * 14;
          const maxUsefulSlip = Math.max(0, maxY - (s.pointerY - s.grabOffsetY + baseSag) + 20);
          if (s.slipOffsetY > maxUsefulSlip) {
            s.slipOffsetY = maxUsefulSlip;
          }
        }

        // Subtle muscular strain tremor when grip is nearly gone or slipping (unless pinned on floor).
        if (s.gripStamina < 0.28 && s.y < maxY - 2) {
          const strain = s.gripStamina <= 0.001 ? 1 : (0.28 - s.gripStamina) / 0.28;
          const amp = (0.45 + strain * 1.15) * clamp(mass / 3.2, 0.65, 1.45);
          s.tremorPhase += dt * (42 + strain * 22);
          tremorX = Math.sin(s.tremorPhase * 1.3) * amp;
          tremorY = Math.cos(s.tremorPhase * 1.9) * amp * 0.65;
        }
      }

      // 2 sub-steps for stable spring-damper physics on all refresh rates.
      const subSteps = 2;
      const h = dt / subSteps;

      for (let i = 0; i < subSteps; i++) {
        if (s.dragging) {
          // Gravity sag scales visibly with window mass, plus progressive fatigue slip.
          const sagY = mass * 14;
          const targetX = s.pointerX - s.grabOffsetX;
          const targetY = s.pointerY - s.grabOffsetY + sagY + s.slipOffsetY;

          // Heavier windows have softer effective stiffness; tired grip softens vertical hold further.
          const gripFactor = 0.68 + 0.32 * s.gripStamina;
          const kX = 165 / Math.pow(mass, 1.08);
          const kY = (165 / Math.pow(mass, 1.12)) * gripFactor;
          const cX = 2 * Math.sqrt(kX) * 0.66;
          const cY = 2 * Math.sqrt(kY) * 0.68;

          const ax = (targetX - s.x) * kX - s.vx * cX;
          const ay = (targetY - s.y) * kY - s.vy * cY;

          s.vx += ax * h;
          s.vy += ay * h;
          s.x += s.vx * h;
          s.y += s.vy * h;

          // Softly bound inside desktop viewport while dragging so it can never be lost.
          if (s.x < -24) {
            s.x = -24;
            if (s.vx < 0) s.vx *= -0.15;
          } else if (s.x > maxX + 24) {
            s.x = maxX + 24;
            if (s.vx > 0) s.vx *= -0.15;
          }
          if (s.y < 0) {
            s.y = 0;
            if (s.vy < 0) s.vy *= -0.15;
          } else if (s.y > maxY + 4) {
            s.y = maxY + 4;
            if (s.vy > 0) s.vy *= -0.12;
          }

          // Pendulum tilt from grab offset (off-center lift) + horizontal lag + slight fatigue droop.
          const grabRelX = s.grabOffsetX / Math.max(1, width) - 0.5;
          const droop = s.gripStamina < 0.25 ? (0.25 - s.gripStamina) * 4.5 : 0;
          const grabTorque = -grabRelX * (mass * 2.1 + droop * 1.4);
          const lagTilt = clamp((targetX - s.x) * 0.025, -5.2, 5.2);
          const targetAngle = clamp(grabTorque + lagTilt, -7.2, 7.2);

          const kA = 110 / Math.sqrt(mass);
          const cA = 2 * Math.sqrt(kA) * 0.72;
          const aAngle = (targetAngle - s.angle) * kA - s.vAngle * cA;
          s.vAngle += aAngle * h;
          s.angle += s.vAngle * h;
        } else {
          // Released: slide with momentum; heavier windows retain inertia longer.
          const dragCoeff = 3.6 / Math.sqrt(mass);
          const damping = Math.exp(-dragCoeff * h);
          s.vx *= damping;
          s.vy *= damping;
          s.x += s.vx * h;
          s.y += s.vy * h;

          const restitution = 0.26;
          if (s.x < 0) {
            s.x = 0;
            if (s.vx < 0) {
              s.vAngle += clamp(s.vx * 0.008, -18, 18);
              s.vx = -s.vx * restitution;
            }
          } else if (s.x > maxX) {
            s.x = maxX;
            if (s.vx > 0) {
              s.vAngle += clamp(s.vx * 0.008, -18, 18);
              s.vx = -s.vx * restitution;
            }
          }

          if (s.y < 0) {
            s.y = 0;
            if (s.vy < 0) s.vy = -s.vy * restitution;
          } else if (s.y > maxY) {
            s.y = maxY;
            if (s.vy > 0) s.vy = -s.vy * restitution;
          }

          // Spring rotation cleanly back to 0° so text rests crisp and flat.
          const kA = 150;
          const cA = 2 * Math.sqrt(kA) * 0.78;
          const aAngle = -s.angle * kA - s.vAngle * cA;
          s.vAngle += aAngle * h;
          s.angle += s.vAngle * h;
        }
      }

      const settled =
        !s.dragging &&
        Math.abs(s.vx) < 1.4 &&
        Math.abs(s.vy) < 1.4 &&
        Math.abs(s.angle) < 0.025 &&
        Math.abs(s.vAngle) < 0.18;

      if (settled) {
        s.vx = 0;
        s.vy = 0;
        s.angle = 0;
        s.vAngle = 0;
        s.x = clamp(Math.round(s.x), 0, maxX);
        s.y = clamp(Math.round(s.y), 0, maxY);
        applyTransform(true);
        updateTether();
        updateGripHud(mass);
        rafRef.current = null;
        return;
      }

      applyTransform(false, tremorX, tremorY);
      updateTether();
      updateGripHud(mass);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [applyTransform, updateGripHud, updateTether]);

  // Apply initial transform and clean up on unmount.
  useEffect(() => {
    applyTransform(true);
    return () => {
      dragCleanupRef.current?.();
      resizeCleanupRef.current?.();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyTransform]);

  // Re-apply transform when toggled out of maximized or resized.
  useEffect(() => {
    const s = stateRef.current;
    const { maxX, maxY } = getBounds(win.width, win.height);
    if (!win.maximized) {
      s.x = clamp(s.x, 0, maxX);
      s.y = clamp(s.y, 0, maxY);
    }
    applyTransform(!s.dragging);
  }, [win.maximized, win.width, win.height, applyTransform]);

  // Keep windows inside viewport if browser resizes.
  useEffect(() => {
    const onWinResize = () => {
      const s = stateRef.current;
      const { width, height } = sizeRef.current;
      const { maxX, maxY } = getBounds(width, height);
      s.x = clamp(s.x, 0, maxX);
      s.y = clamp(s.y, 0, maxY);
      if (!s.dragging) applyTransform(true);
    };
    window.addEventListener("resize", onWinResize);
    return () => window.removeEventListener("resize", onWinResize);
  }, [applyTransform]);

  // Pointer-drag handling on the title bar.
  const handleTitleBarPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      if ((e.target as HTMLElement).closest("button")) return;
      e.preventDefault();
      onFocus();

      const target = e.currentTarget;
      const pointerId = e.pointerId;
      target.setPointerCapture(pointerId);

      const s = stateRef.current;
      const startX = e.clientX;
      const startY = e.clientY;
      let startedMaximized = maximizedRef.current;

      const beginDrag = (px: number, py: number, fromMax: boolean) => {
        const { width, height } = sizeRef.current;
        const { count: domCount, iframes } = domStatsRef.current;
        const mass = computeWindowMassBreakdown(width, height, domCount, iframes).total;
        const grip = computeGripParams(mass);

        // Passively recover grip stamina based on how long the window rested since last drop.
        const now = performance.now();
        if (s.lastReleaseTime > 0) {
          const restedSec = (now - s.lastReleaseTime) / 1000;
          s.gripStamina = clamp(s.gripStamina + restedSec / grip.recoverySec, 0.25, 1);
        } else {
          s.gripStamina = 1;
        }
        s.fatigueTime = 0;
        s.slipOffsetY = 0;

        if (fromMax) {
          maximizedRef.current = false;
          onSetMaximized(false);
          const { maxX } = getBounds(width, height);
          const relX = clamp(px / Math.max(1, window.innerWidth), 0.15, 0.85);
          s.x = clamp(px - width * relX, 0, maxX);
          s.y = 4;
          s.grabOffsetX = px - s.x;
          s.grabOffsetY = 16;
        } else {
          s.grabOffsetX = px - s.x;
          s.grabOffsetY = py - s.y;
        }
        s.dragging = true;
        s.pointerX = px;
        s.pointerY = py;
        s.prevFramePointerY = py;
        s.lastPointerX = px;
        s.lastPointerY = py;
        s.lastMoveTime = now;
        s.dirX = 0;
        s.dirY = 0;
        s.swingOriginX = px;
        s.swingOriginY = py;
        setIsDragging(true);
        onDragActivityRef.current?.(true);
        startLoop();
      };

      if (!startedMaximized) {
        beginDrag(startX, startY, false);
      }

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        const px = ev.clientX;
        const py = ev.clientY;

        if (startedMaximized) {
          if (Math.hypot(px - startX, py - startY) < 6) return;
          startedMaximized = false;
          beginDrag(px, py, true);
          return;
        }

        const now = performance.now();
        const dt = Math.max(0.004, (now - s.lastMoveTime) / 1000);
        const dx = px - s.lastPointerX;
        const dy = py - s.lastPointerY;
        const speedX = Math.abs(dx) / dt;
        const speedY = Math.abs(dy) / dt;

        // Detect horizontal back-and-forth shakes (and vertical as secondary).
        if (Math.abs(dx) > 2) {
          const newDirX: -1 | 1 = dx > 0 ? 1 : -1;
          if (s.dirX !== 0 && newDirX !== s.dirX) {
            const swing = Math.abs(px - s.swingOriginX);
            if (swing >= 38 && speedX >= 180 && now - s.lastShakeTime >= 90) {
              s.lastShakeTime = now;
              const intensity = clamp(swing / 120 + speedX / 2400, 0.65, 1.9);
              onShakeRef.current?.(intensity);
            }
            s.swingOriginX = px;
          } else if (s.dirX === 0) {
            s.swingOriginX = px;
          }
          s.dirX = newDirX;
        }

        if (Math.abs(dy) > 2) {
          const newDirY: -1 | 1 = dy > 0 ? 1 : -1;
          if (s.dirY !== 0 && newDirY !== s.dirY) {
            const swing = Math.abs(py - s.swingOriginY);
            if (swing >= 44 && speedY >= 220 && now - s.lastShakeTime >= 110) {
              s.lastShakeTime = now;
              const intensity = clamp((swing / 140 + speedY / 2600) * 0.85, 0.55, 1.5);
              onShakeRef.current?.(intensity);
            }
            s.swingOriginY = py;
          } else if (s.dirY === 0) {
            s.swingOriginY = py;
          }
          s.dirY = newDirY;
        }

        s.pointerX = px;
        s.pointerY = py;
        s.lastPointerX = px;
        s.lastPointerY = py;
        s.lastMoveTime = now;
      };

      const cleanup = () => {
        target.removeEventListener("pointermove", onMove);
        target.removeEventListener("pointerup", endDrag);
        target.removeEventListener("pointercancel", endDrag);
        dragCleanupRef.current = null;
        onDragActivityRef.current?.(false);
      };

      const endDrag = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        cleanup();
        if (target.hasPointerCapture(pointerId)) {
          target.releasePointerCapture(pointerId);
        }
        if (s.dragging) {
          s.dragging = false;
          s.lastReleaseTime = performance.now();
          s.slipOffsetY = 0;
          s.fatigueTime = 0;
          setIsDragging(false);
          onDragActivityRef.current?.(false);
          startLoop();
        }
      };

      dragCleanupRef.current = cleanup;
      target.addEventListener("pointermove", onMove);
      target.addEventListener("pointerup", endDrag);
      target.addEventListener("pointercancel", endDrag);
    },
    [onFocus, onSetMaximized, startLoop],
  );

  // 8-directional resize handles (dynamically alter window mass live!).
  const startResize = useCallback(
    (dir: ResizeDir, e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || maximizedRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      onFocus();

      const target = e.currentTarget;
      const pointerId = e.pointerId;
      target.setPointerCapture(pointerId);

      const startX = e.clientX;
      const startY = e.clientY;
      const startW = sizeRef.current.width;
      const startH = sizeRef.current.height;
      const s = stateRef.current;
      const startPosX = s.x;
      const startPosY = s.y;
      const vw = window.innerWidth;
      const vh = Math.max(200, window.innerHeight - TASKBAR_HEIGHT);

      setIsResizing(true);
      onDragActivityRef.current?.(true);

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;

        let nextW = startW;
        let nextH = startH;
        let nextX = startPosX;
        let nextY = startPosY;

        if (dir.includes("e")) {
          nextW = clamp(startW + dx, win.minWidth, Math.max(win.minWidth, vw - startPosX));
        }
        if (dir.includes("s")) {
          nextH = clamp(startH + dy, win.minHeight, Math.max(win.minHeight, vh - startPosY));
        }
        if (dir.includes("w")) {
          const maxLeftGrow = startPosX;
          const clampedW = clamp(startW - dx, win.minWidth, startW + maxLeftGrow);
          nextX = startPosX + (startW - clampedW);
          nextW = clampedW;
        }
        if (dir.includes("n")) {
          const maxTopGrow = startPosY;
          const clampedH = clamp(startH - dy, win.minHeight, startH + maxTopGrow);
          nextY = startPosY + (startH - clampedH);
          nextH = clampedH;
        }

        s.x = Math.round(nextX);
        s.y = Math.round(nextY);
        applyTransform(true);
        onResize(Math.round(nextW), Math.round(nextH));
      };

      const cleanup = () => {
        target.removeEventListener("pointermove", onMove);
        target.removeEventListener("pointerup", onUp);
        target.removeEventListener("pointercancel", onUp);
        resizeCleanupRef.current = null;
        onDragActivityRef.current?.(false);
      };

      const onUp = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        cleanup();
        if (target.hasPointerCapture(pointerId)) {
          target.releasePointerCapture(pointerId);
        }
        setIsResizing(false);
        onDragActivityRef.current?.(false);
      };

      resizeCleanupRef.current = cleanup;
      target.addEventListener("pointermove", onMove);
      target.addEventListener("pointerup", onUp);
      target.addEventListener("pointercancel", onUp);
    },
    [applyTransform, onFocus, onResize, win.minHeight, win.minWidth],
  );

  const isHeavy = massBreakdown.total >= 4.2;
  const isVeryHeavy = massBreakdown.total >= 5.6;
  const massTooltip = [
    `Window weight: ${massBreakdown.total.toFixed(1)} kg`,
    `• Size (${win.width}×${win.height}): ${massBreakdown.areaMass.toFixed(1)} kg`,
    `• UI elements (${massBreakdown.domCount}${massBreakdown.iframeCount ? ` + ${massBreakdown.iframeCount} live page` : ""}): ${massBreakdown.domMass.toFixed(1)} kg`,
    `• Cursor hold stamina: ~${gripInfo.maxHoldSec.toFixed(1)}s before slipping`,
    `Tip: Resize smaller to lift longer.`,
  ].join("\n");

  const weightBadge = (
    <span
      title={massTooltip}
      className={cn(
        "inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[10.5px] tabular-nums leading-none transition-colors duration-150",
        isResizing || isDragging
          ? isVeryHeavy
            ? "bg-[#FDE7E9] font-medium text-[#A4262C]"
            : isHeavy
              ? "bg-[#FFF4CE] font-medium text-[#8A5A00]"
              : "bg-[#005FB8]/10 font-medium text-[#005FB8]"
          : isVeryHeavy
            ? "bg-[#FDE7E9]/70 text-[#A4262C]/85"
            : isHeavy
              ? "bg-[#FFF4CE]/70 text-[#8A5A00]/80"
              : isFocused
                ? "text-black/45 hover:bg-black/[0.04]"
                : "text-black/30",
      )}
    >
      {massBreakdown.total.toFixed(1)} kg
    </span>
  );

  const gripBarOverlay = (
    <div
      ref={gripBarTrackRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-black/[0.06] opacity-0 transition-opacity duration-150"
    >
      <div
        ref={gripBarFillRef}
        className="h-full w-full origin-left bg-[#005FB8]"
        style={{ transform: "scaleX(1)" }}
      />
    </div>
  );

  const shieldBody = isDragging || isResizing || suppressBodyPointer;

  return (
    <>
      {/* Subtle elastic tension tether shown when a heavy window lags or slips behind the cursor */}
      <svg
        ref={tetherSvgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-75"
        style={{ zIndex: win.zIndex + 1, opacity: 0 }}
      >
        <line
          ref={tetherLineRef}
          stroke="#005FB8"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <circle ref={tetherDotRef} r="3" fill="#005FB8" />
      </svg>

      {/* Floating grip strain / slip status chip (DOM-updated at 60fps in RAF) */}
      <div
        ref={gripChipRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition-opacity duration-100"
        style={{ zIndex: win.zIndex + 2, opacity: 0 }}
      />

      <div
        ref={frameRef}
        className={cn(
          "absolute left-0 top-0 will-change-transform",
          win.minimized ? "pointer-events-none" : "pointer-events-auto",
        )}
        style={{
          zIndex: win.zIndex,
          width: win.maximized ? "100%" : win.width,
          height: win.maximized ? "100%" : win.height,
          transformOrigin: "50% 16px",
        }}
      >
        <div
          className={cn(
            "relative h-full w-full transition-[opacity,transform] duration-200 ease-out",
            win.minimized ? "translate-y-10 scale-[0.92] opacity-0" : "animate-window-open opacity-100",
          )}
        >
          <Win11Window
            title={win.title}
            icon={icon}
            fillContainer
            hostileControls
            isFocused={isFocused}
            isMaximized={win.maximized}
            isDragging={isDragging}
            onWindowPointerDown={onFocus}
            onTitleBarPointerDown={handleTitleBarPointerDown}
            onTitleBarDoubleClick={onToggleMaximize}
            onMinimize={onMinimize}
            onMaximize={onToggleMaximize}
            onClose={onRequestClose}
            onHostileAction={onHostileAction}
            titleBarExtra={titleBarExtra}
            titleBarRight={weightBadge}
            titleBarOverlay={gripBarOverlay}
            bodyRef={bodyRef}
            bodyClassName={cn("overflow-hidden", bodyClassName)}
          >
            {children}
            {shieldBody && <div className="absolute inset-0 z-50 bg-transparent" />}
          </Win11Window>

          {/* 8-directional resize handles (every window is resizable to tune its weight) */}
          {win.resizable && !win.maximized && !win.minimized && (
            <>
              {RESIZE_HANDLES.map(({ dir, className, cursor }) => (
                <div
                  key={dir}
                  onPointerDown={(e) => startResize(dir, e)}
                  title="Resize (bigger windows weigh more & slip faster)"
                  className={cn("absolute z-20", className, cursor)}
                />
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}
