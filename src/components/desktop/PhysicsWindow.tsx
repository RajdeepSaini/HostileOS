import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "../../utils/cn";
import { Win11Window, type HostileActionKind } from "../win11/Window";
import { computeWindowMass, TASKBAR_HEIGHT, type WindowInstance } from "./types";

interface Props {
  win: WindowInstance;
  icon: ReactNode;
  isFocused: boolean;
  onFocus: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onSetMaximized: (value: boolean) => void;
  onRequestClose: () => void;
  onResize: (width: number, height: number) => void;
  onHostileAction: (kind: HostileActionKind) => void;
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
  grabOffsetX: number;
  grabOffsetY: number;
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
  onFocus,
  onMinimize,
  onToggleMaximize,
  onSetMaximized,
  onRequestClose,
  onResize,
  onHostileAction,
  onShake,
  titleBarExtra,
  bodyClassName,
  children,
}: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const tetherLineRef = useRef<SVGLineElement>(null);
  const tetherDotRef = useRef<SVGCircleElement>(null);
  const tetherSvgRef = useRef<SVGSVGElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Keep latest props in refs for the RAF loop without re-subscribing.
  const sizeRef = useRef({ width: win.width, height: win.height });
  sizeRef.current = { width: win.width, height: win.height };
  const maximizedRef = useRef(win.maximized);
  maximizedRef.current = win.maximized;
  const onShakeRef = useRef(onShake);
  onShakeRef.current = onShake;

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
    grabOffsetX: 0,
    grabOffsetY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastMoveTime: 0,
    dirX: 0,
    dirY: 0,
    swingOriginX: 0,
    swingOriginY: 0,
    lastShakeTime: 0,
  });

  const applyTransform = useCallback((settled = false) => {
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
      el.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0px) rotate(${s.angle.toFixed(3)}deg)`;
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
    if (dist < 30) {
      svg.style.opacity = "0";
      return;
    }
    const opacity = clamp((dist - 30) / 140, 0, 0.55);
    svg.style.opacity = opacity.toFixed(3);
    line.setAttribute("x1", anchorX.toFixed(1));
    line.setAttribute("y1", anchorY.toFixed(1));
    line.setAttribute("x2", s.pointerX.toFixed(1));
    line.setAttribute("y2", s.pointerY.toFixed(1));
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
      const mass = computeWindowMass(width, height);
      const { maxX, maxY } = getBounds(width, height);

      if (maximizedRef.current) {
        s.vx = 0;
        s.vy = 0;
        s.angle = 0;
        s.vAngle = 0;
        applyTransform(true);
        updateTether();
        rafRef.current = null;
        return;
      }

      // 2 sub-steps for stable spring-damper physics on all refresh rates.
      const subSteps = 2;
      const h = dt / subSteps;

      for (let i = 0; i < subSteps; i++) {
        if (s.dragging) {
          // Gravity sag scales visibly with window mass.
          const sagY = mass * 16;
          const targetX = s.pointerX - s.grabOffsetX;
          const targetY = s.pointerY - s.grabOffsetY + sagY;

          // Heavier windows have softer effective stiffness (lag & resist quick yanks).
          const k = 165 / Math.pow(mass, 1.12);
          const c = 2 * Math.sqrt(k) * 0.66;

          const ax = (targetX - s.x) * k - s.vx * c;
          const ay = (targetY - s.y) * k - s.vy * c;

          s.vx += ax * h;
          s.vy += ay * h;
          s.x += s.vx * h;
          s.y += s.vy * h;

          // Softly bound inside desktop viewport while dragging so it can't disappear.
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
          } else if (s.y > maxY + 12) {
            s.y = maxY + 12;
            if (s.vy > 0) s.vy *= -0.15;
          }

          // Pendulum tilt from grab offset (off-center lift) + horizontal lag.
          const grabRelX = s.grabOffsetX / Math.max(1, width) - 0.5;
          const grabTorque = -grabRelX * mass * 2.4;
          const lagTilt = clamp((targetX - s.x) * 0.026, -5.2, 5.2);
          const targetAngle = clamp(grabTorque + lagTilt, -6.5, 6.5);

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

          const restitution = 0.28;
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
        rafRef.current = null;
        return;
      }

      applyTransform(false);
      updateTether();
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [applyTransform, updateTether]);

  // Apply initial transform and clean up on unmount.
  useEffect(() => {
    applyTransform(true);
    return () => {
      dragCleanupRef.current?.();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyTransform]);

  // Re-apply transform when toggled out of maximized.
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
        const { width } = sizeRef.current;
        if (fromMax) {
          maximizedRef.current = false;
          onSetMaximized(false);
          const { maxX } = getBounds(width, sizeRef.current.height);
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
        s.lastPointerX = px;
        s.lastPointerY = py;
        s.lastMoveTime = performance.now();
        s.dirX = 0;
        s.dirY = 0;
        s.swingOriginX = px;
        s.swingOriginY = py;
        setIsDragging(true);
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
      };

      const endDrag = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        cleanup();
        if (target.hasPointerCapture(pointerId)) {
          target.releasePointerCapture(pointerId);
        }
        if (s.dragging) {
          s.dragging = false;
          setIsDragging(false);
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

  // Subtle bottom-right resize handle (dynamically alters window mass!).
  const handleResizePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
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

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        const maxW = Math.max(win.minWidth, window.innerWidth - s.x);
        const maxH = Math.max(win.minHeight, window.innerHeight - TASKBAR_HEIGHT - s.y);
        const nextW = Math.round(clamp(startW + (ev.clientX - startX), win.minWidth, maxW));
        const nextH = Math.round(clamp(startH + (ev.clientY - startY), win.minHeight, maxH));
        onResize(nextW, nextH);
      };

      const onUp = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        target.removeEventListener("pointermove", onMove);
        target.removeEventListener("pointerup", onUp);
        target.removeEventListener("pointercancel", onUp);
        if (target.hasPointerCapture(pointerId)) {
          target.releasePointerCapture(pointerId);
        }
      };

      target.addEventListener("pointermove", onMove);
      target.addEventListener("pointerup", onUp);
      target.addEventListener("pointercancel", onUp);
    },
    [onFocus, onResize, win.minHeight, win.minWidth],
  );

  return (
    <>
      {/* Subtle elastic tension tether shown only when a heavy window lags far behind the cursor */}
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
            win.minimized
              ? "translate-y-10 scale-[0.92] opacity-0"
              : "animate-window-open opacity-100",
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
            bodyClassName={cn("overflow-hidden", bodyClassName)}
          >
            {children}
          </Win11Window>

          {win.resizable && !win.maximized && !win.minimized && (
            <div
              onPointerDown={handleResizePointerDown}
              title="Resize (warning: bigger windows are heavier)"
              className="absolute bottom-0 right-0 z-10 h-3.5 w-3.5 cursor-nwse-resize"
            />
          )}
        </div>
      </div>
    </>
  );
}
