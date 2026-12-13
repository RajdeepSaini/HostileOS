import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "../../utils/cn";
import {
  recognizeCharacter,
  type Point,
  type RecognitionCandidate,
  type RecognizerMode,
} from "../../utils/handwritingRecognizer";
import { BackspaceIcon, DropIcon } from "../icons";
import { MenuRow } from "../win11/Field";

interface NoteChar {
  ch: string;
  /** Visual opacity when drawn (1.0 for pre-existing text). */
  opacity: number;
}

interface DrawnSegment {
  x: number;
  y: number;
  ink: number; // 0..100 when laid down
}

export interface ShakeSignal {
  count: number;
  intensity: number;
}

interface Props {
  fileName: string;
  initialText: string;
  massKg: number;
  shakeSignal: ShakeSignal;
  onDryChange?: (isDry: boolean) => void;
  onToast: (msg: string) => void;
}

const AUTO_COMMIT_MS = 1050;
const INK_PER_PIXEL = 0.042;
const INK_PER_STROKE = 2.4;

function toNoteChars(text: string): NoteChar[] {
  return Array.from(text).map((ch) => ({ ch, opacity: 1 }));
}

export function InkPad({ fileName, initialText, massKg, shakeSignal, onDryChange, onToast }: Props) {
  const [chars, setChars] = useState<NoteChar[]>(() => toNoteChars(initialText));
  const [ink, setInk] = useState(100);
  const [mode, setMode] = useState<RecognizerMode>("upper");
  const [monoFont, setMonoFont] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [openMenu, setOpenMenu] = useState<"file" | "edit" | "view" | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<RecognitionCandidate[]>([]);
  const [commitProgress, setCommitProgress] = useState(0); // 0..1
  const [hasStrokes, setHasStrokes] = useState(false);
  const [refillPulse, setRefillPulse] = useState(0);
  const [refillMsg, setRefillMsg] = useState<string | null>(null);
  const [lastSwap, setLastSwap] = useState<{ index: number; alts: string[]; opacity: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padWrapRef = useRef<HTMLDivElement>(null);
  const docEndRef = useRef<HTMLSpanElement>(null);

  const inkRef = useRef(100);
  inkRef.current = ink;
  const strokesRef = useRef<DrawnSegment[][]>([]);
  const activeStrokeRef = useRef<DrawnSegment[] | null>(null);
  const commitTimerRef = useRef<number | null>(null);
  const commitRafRef = useRef<number | null>(null);
  const commitStartRef = useRef(0);
  const bannerTimerRef = useRef<number>(0);
  const refillMsgTimerRef = useRef<number>(0);
  const swapTimerRef = useRef<number>(0);
  const lastShakeCountRef = useRef(shakeSignal.count);
  const wasDryRef = useRef(false);
  const charsLenRef = useRef(chars.length);
  charsLenRef.current = chars.length;

  const flashBanner = useCallback((msg: string) => {
    setBanner(msg);
    window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBanner(null), 2800);
  }, []);

  // Notify parent when ink transitions between dry and usable.
  useEffect(() => {
    const isDry = ink <= 0.5;
    if (isDry !== wasDryRef.current) {
      wasDryRef.current = isDry;
      onDryChange?.(isDry);
    }
  }, [ink, onDryChange]);

  // Refill ink when the window is physically shaken by its title bar!
  useEffect(() => {
    if (shakeSignal.count === lastShakeCountRef.current) return;
    lastShakeCountRef.current = shakeSignal.count;

    const prev = inkRef.current;
    if (prev >= 100) return;
    const gain = Math.round(14 * shakeSignal.intensity);
    const next = Math.min(100, prev + gain);
    inkRef.current = next;
    setInk(next);
    setRefillPulse((n) => n + 1);
    window.clearTimeout(refillMsgTimerRef.current);
    setRefillMsg(next >= 100 ? "Ink full! Please stop shaking me." : `+${gain}% ink · keep shaking`);
    refillMsgTimerRef.current = window.setTimeout(() => setRefillMsg(null), 1600);
  }, [shakeSignal]);

  // Cleanup timers on unmount.
  useEffect(
    () => () => {
      if (commitTimerRef.current !== null) window.clearTimeout(commitTimerRef.current);
      if (commitRafRef.current !== null) cancelAnimationFrame(commitRafRef.current);
      window.clearTimeout(bannerTimerRef.current);
      window.clearTimeout(refillMsgTimerRef.current);
      window.clearTimeout(swapTimerRef.current);
    },
    [],
  );

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (showGuides) {
      // Subtle Windows Ink ruled guide lines + centered letter box hint
      const boxSize = Math.min(h - 24, 156);
      const bx = (w - boxSize) / 2;
      const by = (h - boxSize) / 2;

      ctx.strokeStyle = "rgba(0, 95, 184, 0.14)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(Math.round(bx) + 0.5, Math.round(by) + 0.5, Math.round(boxSize), Math.round(boxSize));

      // Midline
      ctx.beginPath();
      ctx.moveTo(16, Math.round(by + boxSize * 0.5) + 0.5);
      ctx.lineTo(w - 16, Math.round(by + boxSize * 0.5) + 0.5);
      ctx.stroke();

      // Baseline
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(0, 95, 184, 0.22)";
      ctx.beginPath();
      ctx.moveTo(16, Math.round(by + boxSize * 0.85) + 0.5);
      ctx.lineTo(w - 16, Math.round(by + boxSize * 0.85) + 0.5);
      ctx.stroke();
    }

    // Draw recorded strokes with per-segment fading ink.
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const stroke of strokesRef.current) {
      if (stroke.length === 0) continue;
      if (stroke.length === 1) {
        const p = stroke[0];
        const alpha = p.ink <= 0.5 ? 0 : 0.08 + (p.ink / 100) * 0.9;
        ctx.fillStyle = `rgba(18, 28, 45, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      for (let i = 1; i < stroke.length; i++) {
        const a = stroke[i - 1];
        const b = stroke[i];
        const segInk = (a.ink + b.ink) * 0.5;
        if (segInk <= 0.4) continue;
        // Slight scratchy skip when nearly empty
        if (segInk < 14 && i % 4 === 0) continue;
        const alpha = 0.07 + Math.pow(segInk / 100, 0.85) * 0.9;
        const width = segInk < 30 ? 2.6 + (segInk / 30) * 3.2 : 5.8;
        ctx.strokeStyle = `rgba(18, 28, 45, ${alpha.toFixed(3)})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  }, [showGuides]);

  // Keep canvas resolution crisp across resize / maximize.
  useEffect(() => {
    const wrap = padWrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const syncSize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const cw = Math.max(1, Math.round(rect.width * dpr));
      const ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        redrawCanvas();
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [redrawCanvas]);

  useEffect(() => {
    redrawCanvas();
  }, [showGuides, redrawCanvas]);

  const cancelCommit = useCallback(() => {
    if (commitTimerRef.current !== null) {
      window.clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
    if (commitRafRef.current !== null) {
      cancelAnimationFrame(commitRafRef.current);
      commitRafRef.current = null;
    }
    setCommitProgress(0);
  }, []);

  const clearPad = useCallback(() => {
    cancelCommit();
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setHasStrokes(false);
    setCandidates([]);
    redrawCanvas();
  }, [cancelCommit, redrawCanvas]);

  const commitCharacter = useCallback(
    (char: string, alts: string[] = []) => {
      cancelCommit();
      // Compute average ink of the drawn strokes so appended text reflects fading ink.
      let sum = 0;
      let count = 0;
      for (const s of strokesRef.current) {
        for (const p of s) {
          sum += p.ink;
          count++;
        }
      }
      const avgInk = count > 0 ? sum / count : inkRef.current;
      const opacity = Math.max(0.24, Math.min(1, 0.24 + (avgInk / 100) * 0.76));

      const nextIdx = charsLenRef.current;
      charsLenRef.current = nextIdx + 1;
      setChars((prev) => [...prev, { ch: char, opacity }]);
      if (alts.length > 0) {
        window.clearTimeout(swapTimerRef.current);
        setLastSwap({ index: nextIdx, alts, opacity });
        swapTimerRef.current = window.setTimeout(() => setLastSwap(null), 4000);
      } else {
        setLastSwap(null);
      }

      strokesRef.current = [];
      activeStrokeRef.current = null;
      setHasStrokes(false);
      setCandidates([]);
      redrawCanvas();

      requestAnimationFrame(() => {
        docEndRef.current?.scrollIntoView({ block: "nearest" });
      });
    },
    [cancelCommit, redrawCanvas],
  );

  const scheduleCommit = useCallback(
    (top: RecognitionCandidate[]) => {
      cancelCommit();
      if (top.length === 0) return;
      commitStartRef.current = performance.now();

      const step = (now: number) => {
        const p = Math.min(1, (now - commitStartRef.current) / AUTO_COMMIT_MS);
        setCommitProgress(p);
        if (p < 1) {
          commitRafRef.current = requestAnimationFrame(step);
        }
      };
      commitRafRef.current = requestAnimationFrame(step);

      commitTimerRef.current = window.setTimeout(() => {
        commitCharacter(
          top[0].char,
          top.slice(1).map((c) => c.char),
        );
      }, AUTO_COMMIT_MS);
    },
    [cancelCommit, commitCharacter],
  );

  const getLocalPoint = (e: ReactPointerEvent<HTMLCanvasElement> | PointerEvent): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setOpenMenu(null);

    if (inkRef.current <= 0.5) {
      flashBanner("Pen is dry! Grab the Notepad title bar and shake the window back and forth.");
      return;
    }

    cancelCommit();
    const canvas = e.currentTarget;
    canvas.setPointerCapture(e.pointerId);

    // Small nib dab cost per stroke start
    const nextInk = Math.max(0, inkRef.current - INK_PER_STROKE);
    inkRef.current = nextInk;
    setInk(nextInk);

    const pt = getLocalPoint(e);
    const stroke: DrawnSegment[] = [{ x: pt.x, y: pt.y, ink: Math.max(1, nextInk) }];
    strokesRef.current.push(stroke);
    activeStrokeRef.current = stroke;
    setHasStrokes(true);
    redrawCanvas();
  };

  const handleCanvasPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stroke = activeStrokeRef.current;
    if (!stroke) return;
    const pt = getLocalPoint(e);
    const prev = stroke[stroke.length - 1];
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    if (dist < 1.8) return;

    if (inkRef.current <= 0.5) {
      // Pen ran dry mid-stroke!
      return;
    }

    const drain = dist * INK_PER_PIXEL;
    const nextInk = Math.max(0, inkRef.current - drain);
    inkRef.current = nextInk;
    setInk(nextInk);

    stroke.push({ x: pt.x, y: pt.y, ink: nextInk });
    redrawCanvas();
  };

  const finishStroke = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    activeStrokeRef.current = null;

    // Recognize from raw stroke geometry (ignoring visual fade) so faint letters still work.
    const rawStrokes: Point[][] = strokesRef.current.map((s) => s.map(({ x, y }) => ({ x, y })));
    const matches = recognizeCharacter(rawStrokes, mode);
    setCandidates(matches);
    scheduleCommit(matches);
  };

  // Re-run recognition if user switches ABC / abc / 123 while strokes are on the pad.
  useEffect(() => {
    if (strokesRef.current.length === 0 || activeStrokeRef.current) return;
    const rawStrokes: Point[][] = strokesRef.current.map((s) => s.map(({ x, y }) => ({ x, y })));
    const matches = recognizeCharacter(rawStrokes, mode);
    setCandidates(matches);
    scheduleCommit(matches);
  }, [mode, scheduleCommit]);

  const handleDocKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Preserve global tester shortcuts (Shift+R, Shift+B, Shift+L).
    if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === "r" || k === "b" || k === "l") return;
    }
    if (e.key === "Escape" || e.key === "Tab") return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
      e.preventDefault();
      flashBanner("Paste blocked. Every letter in InkPad must be hand-crafted.");
      return;
    }
    if (e.key.length === 1 || e.key === "Backspace" || e.key === "Enter" || e.key === "Delete") {
      e.preventDefault();
      flashBanner("Physical keyboard disabled. Draw your letters on the InkPad canvas below.");
    }
  };

  const appendLiteral = (ch: string) => {
    setLastSwap(null);
    setChars((prev) => [...prev, { ch, opacity: 1 }]);
    requestAnimationFrame(() => docEndRef.current?.scrollIntoView({ block: "nearest" }));
  };

  const handleBackspace = () => {
    setLastSwap(null);
    setChars((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));
  };

  const swapLastChar = (alt: string) => {
    if (!lastSwap) return;
    setChars((prev) => {
      if (lastSwap.index >= prev.length) return prev;
      const copy = [...prev];
      copy[lastSwap.index] = { ch: alt, opacity: lastSwap.opacity };
      return copy;
    });
    setLastSwap(null);
  };

  const { lineCount, colCount } = useMemo(() => {
    let lines = 1;
    let col = 1;
    for (const c of chars) {
      if (c.ch === "\n") {
        lines++;
        col = 1;
      } else {
        col++;
      }
    }
    return { lineCount: lines, colCount: col };
  }, [chars]);

  const inkPct = Math.round(ink);
  const isDry = ink <= 0.5;
  const isLow = ink < 28 && !isDry;

  return (
    <div
      className="flex h-full flex-col bg-[#F9F9F9] text-black/90"
      onClick={() => openMenu && setOpenMenu(null)}
    >
      {/* Menu bar (authentic Windows 11 Notepad) */}
      <div className="relative flex h-8 shrink-0 items-center gap-0.5 border-b border-black/[0.06] bg-[#F3F3F3] px-2 text-[12px]">
        {(["file", "edit", "view"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenMenu((cur) => (cur === m ? null : m));
            }}
            className={cn(
              "rounded-[4px] px-2.5 py-1 capitalize transition-colors hover:bg-black/[0.06]",
              openMenu === m && "bg-black/[0.08]",
            )}
          >
            {m}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-2 pr-1 text-[11px] text-black/50">
          <span>InkPad Mode</span>
        </div>

        {openMenu === "file" && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute left-2 top-8 z-20 w-48 animate-fade-in rounded-lg border border-black/10 bg-white/97 p-1 shadow-[0_10px_30px_rgba(0,0,0,0.2)] backdrop-blur-xl"
          >
            <MenuRow
              onClick={() => {
                setChars([]);
                clearPad();
                setOpenMenu(null);
              }}
            >
              New (clear note)
            </MenuRow>
            <MenuRow
              onClick={() => {
                setOpenMenu(null);
                onToast(`Saved "${fileName}" to C:\\Users\\You\\Void\\. It feels very secure.`);
              }}
            >
              Save
            </MenuRow>
            <MenuRow
              onClick={() => {
                setOpenMenu(null);
                onToast("Print failed: printer is also out of ink. Try shaking it.");
              }}
            >
              Print…
            </MenuRow>
          </div>
        )}

        {openMenu === "edit" && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute left-12 top-8 z-20 w-48 animate-fade-in rounded-lg border border-black/10 bg-white/97 p-1 shadow-[0_10px_30px_rgba(0,0,0,0.2)] backdrop-blur-xl"
          >
            <MenuRow
              onClick={() => {
                appendLiteral(" ");
                setOpenMenu(null);
              }}
            >
              Insert Space
            </MenuRow>
            <MenuRow
              onClick={() => {
                appendLiteral("\n");
                setOpenMenu(null);
              }}
            >
              Insert New Line
            </MenuRow>
            <MenuRow
              onClick={() => {
                handleBackspace();
                setOpenMenu(null);
              }}
            >
              Delete Last Character
            </MenuRow>
            <div className="my-1 h-px bg-black/10" />
            <MenuRow
              onClick={() => {
                setOpenMenu(null);
                flashBanner("Paste blocked. Every letter in InkPad must be hand-crafted.");
              }}
            >
              Paste (disabled)
            </MenuRow>
          </div>
        )}

        {openMenu === "view" && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute left-24 top-8 z-20 w-52 animate-fade-in rounded-lg border border-black/10 bg-white/97 p-1 shadow-[0_10px_30px_rgba(0,0,0,0.2)] backdrop-blur-xl"
          >
            <MenuRow
              onClick={() => {
                setMonoFont((v) => !v);
                setOpenMenu(null);
              }}
            >
              Font: {monoFont ? "Consolas ✓" : "Segoe UI ✓"}
            </MenuRow>
            <MenuRow
              onClick={() => {
                setShowGuides((v) => !v);
                setOpenMenu(null);
              }}
            >
              {showGuides ? "Hide" : "Show"} handwriting guides
            </MenuRow>
          </div>
        )}
      </div>

      {/* Inline InfoBar when user tries typing or pen is dry */}
      {banner && (
        <div className="flex shrink-0 animate-fade-in items-center justify-between border-b border-[#9A6700]/20 bg-[#FFF4CE] px-3 py-1.5 text-[12px] text-[#5C3D00]">
          <span>{banner}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="ml-2 rounded px-1.5 py-0.5 text-[11px] hover:bg-black/5"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Document display (read-only; keyboard typing blocked) */}
      <div
        tabIndex={0}
        onKeyDown={handleDocKeyDown}
        onPaste={(e) => {
          e.preventDefault();
          flashBanner("Paste blocked. Draw it yourself.");
        }}
        aria-label={`${fileName} document text (keyboard disabled; draw below)`}
        className={cn(
          "min-h-[110px] flex-1 overflow-y-auto whitespace-pre-wrap break-words bg-white px-4 py-3 text-[14px] leading-6 outline-none",
          monoFont ? "font-mono text-[13px]" : "font-sans",
        )}
      >
        {chars.length === 0 && (
          <span className="pointer-events-none text-black/35">
            Keyboard typing is disabled. Draw a letter in the InkPad below to begin…
          </span>
        )}
        {chars.map((c, i) => (
          <span key={i} style={c.opacity < 0.99 ? { color: `rgba(18, 28, 45, ${c.opacity.toFixed(2)})` } : undefined}>
            {c.ch}
          </span>
        ))}
        <span
          ref={docEndRef}
          aria-hidden="true"
          className="ml-[1px] inline-block h-[16px] w-[1.5px] translate-y-[3px] animate-caret-blink bg-[#005FB8]"
        />
      </div>

      {/* Quick "Did you mean?" swap strip after auto-commit */}
      {lastSwap && (
        <div className="flex shrink-0 animate-fade-in items-center gap-1.5 border-t border-black/[0.06] bg-[#F3F8FD] px-3 py-1 text-[11.5px] text-black/65">
          <span>Wrong letter? Swap last with:</span>
          {lastSwap.alts.map((alt) => (
            <button
              key={alt}
              type="button"
              onClick={() => swapLastChar(alt)}
              className="rounded-[4px] border border-black/10 bg-white px-2 py-0.5 font-semibold text-black/85 hover:border-[#005FB8] hover:text-[#005FB8]"
            >
              {alt}
            </button>
          ))}
        </div>
      )}

      {/* Handwriting toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-black/[0.08] bg-[#F3F3F3] px-3 py-2">
        <div className="flex items-center gap-1">
          {/* Mode segmented control */}
          <div className="mr-1 inline-flex rounded-[4px] border border-black/10 bg-white/80 p-0.5 text-[11.5px]">
            {(
              [
                ["upper", "ABC"],
                ["lower", "abc"],
                ["digits", "123"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-[3px] px-2 py-0.5 font-medium transition-colors",
                  mode === m ? "bg-[#005FB8] text-white" : "text-black/70 hover:bg-black/[0.05]",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => appendLiteral(" ")}
            className="h-7 rounded-[4px] border border-black/[0.08] border-b-black/[0.16] bg-white px-2.5 text-[12px] hover:bg-[#F9F9F9] active:bg-black/[0.04]"
          >
            Space
          </button>
          <button
            type="button"
            onClick={() => appendLiteral("\n")}
            className="h-7 rounded-[4px] border border-black/[0.08] border-b-black/[0.16] bg-white px-2.5 text-[12px] hover:bg-[#F9F9F9] active:bg-black/[0.04]"
          >
            ↵ Enter
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            title="Backspace"
            className="flex h-7 items-center gap-1 rounded-[4px] border border-black/[0.08] border-b-black/[0.16] bg-white px-2 text-[12px] hover:bg-[#F9F9F9] active:bg-black/[0.04]"
          >
            <BackspaceIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          {hasStrokes && (
            <button
              type="button"
              onClick={clearPad}
              className="h-7 rounded-[4px] border border-black/[0.08] bg-white/70 px-2 text-[12px] text-black/70 hover:bg-white"
            >
              Clear pad
            </button>
          )}
        </div>

        {/* Ink level cartridge gauge */}
        <div
          key={refillPulse}
          className={cn(
            "flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11.5px]",
            refillPulse > 0 && "animate-ink-pulse",
            isDry
              ? "border-[#C42B1C]/35 bg-[#FDE7E9] text-[#A4262C]"
              : isLow
                ? "border-[#9A6700]/30 bg-[#FFF4CE] text-[#6B4A00]"
                : "border-black/10 bg-white/85 text-black/75",
          )}
          title="Every stroke drains ink. Shake the window by its title bar to refill."
        >
          <DropIcon
            className={cn(
              "h-3.5 w-3.5 shrink-0",
              isDry ? "text-[#C42B1C]" : isLow ? "text-[#B47800]" : "text-[#005FB8]",
            )}
          />
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-black/10">
            <div
              className={cn(
                "h-full rounded-full transition-[width,background-color] duration-150",
                isDry ? "bg-[#C42B1C]" : isLow ? "bg-[#C98A00]" : "bg-[#005FB8]",
              )}
              style={{ width: `${inkPct}%` }}
            />
          </div>
          <span className="min-w-[30px] text-right font-medium tabular-nums">{inkPct}%</span>
        </div>
      </div>

      {/* Drawing canvas region */}
      <div className="relative h-[200px] shrink-0 bg-[#EFEFEF] px-3 pb-2.5 pt-1">
        <div
          ref={padWrapRef}
          className={cn(
            "relative h-full w-full overflow-hidden rounded-md border bg-white shadow-inner",
            isDry ? "border-[#C42B1C]/40" : "border-black/[0.12]",
          )}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className={cn(
              "block h-full w-full touch-none",
              isDry ? "cursor-not-allowed" : "cursor-crosshair",
            )}
          />

          {/* Idle prompt */}
          {!hasStrokes && !isDry && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[13px] font-medium text-black/35">
                Draw one {mode === "digits" ? "digit (0–9)" : mode === "lower" ? "letter (a–z)" : "block letter (A–Z)"}
              </span>
              <span className="mt-0.5 text-[11px] text-black/28">
                Multi-stroke supported · auto-inserts after a brief pause
              </span>
            </div>
          )}

          {/* Refill feedback badge */}
          {refillMsg && (
            <div className="pointer-events-none absolute left-3 top-2.5 animate-fade-in rounded-full bg-[#005FB8] px-2.5 py-0.5 text-[11px] font-medium text-white shadow">
              {refillMsg}
            </div>
          )}

          {/* Low-ink whisper */}
          {isLow && !refillMsg && !hasStrokes && (
            <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#FFF4CE] px-2.5 py-0.5 text-[11px] text-[#6B4A00]">
              Ink running low — shake this window by its title bar to refill
            </div>
          )}

          {/* Live recognition candidates + auto-commit bar */}
          {candidates.length > 0 && (
            <div className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-md border border-black/10 bg-white/95 p-1 shadow-sm backdrop-blur">
              <span className="px-1 text-[11px] text-black/50">Detected:</span>
              {candidates.map((c, idx) => (
                <button
                  key={c.char}
                  type="button"
                  onClick={() =>
                    commitCharacter(
                      c.char,
                      candidates.filter((x) => x.char !== c.char).map((x) => x.char),
                    )
                  }
                  className={cn(
                    "flex h-7 min-w-[28px] items-center justify-center rounded-[4px] px-1.5 text-[14px] font-semibold transition-colors",
                    idx === 0
                      ? "bg-[#005FB8] text-white hover:bg-[#1A6DBE]"
                      : "border border-black/10 bg-white text-black/80 hover:bg-black/[0.05]",
                  )}
                  title={`Insert "${c.char}" (${Math.round(c.score * 100)}% match)`}
                >
                  {c.char}
                </button>
              ))}
            </div>
          )}

          {/* Thin auto-commit countdown strip */}
          {commitProgress > 0 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-black/[0.06]">
              <div
                className="h-full bg-[#005FB8]"
                style={{ width: `${Math.round(commitProgress * 100)}%` }}
              />
            </div>
          )}

          {/* Out-of-ink overlay */}
          {isDry && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-white/88 px-6 text-center backdrop-blur-[2px]">
              <div className="flex animate-shake-hint items-center gap-2 rounded-full border border-[#C42B1C]/25 bg-[#FDE7E9] px-3 py-1 text-[12px] font-semibold text-[#A4262C]">
                <span>←</span>
                <DropIcon className="h-3.5 w-3.5" />
                <span>Out of ink</span>
                <span>→</span>
              </div>
              <p className="mt-2 max-w-[340px] text-[12.5px] leading-4 text-black/70">
                Grab the <span className="font-semibold">Notepad title bar</span> at the top and shake this heavy window
                back and forth to refill the pen.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Status bar (classic Win11 Notepad) */}
      <div className="flex h-6 shrink-0 items-center justify-between border-t border-black/[0.07] bg-[#F3F3F3] px-3 text-[11px] text-black/55">
        <div className="flex items-center gap-4 tabular-nums">
          <span>
            Ln {lineCount}, Col {colCount}
          </span>
          <span>{chars.length} characters</span>
        </div>
        <div className="flex items-center gap-4 tabular-nums">
          <span className="hidden sm:inline">Mass: {massKg.toFixed(1)} kg</span>
          <span className="hidden sm:inline">Windows (CRLF)</span>
          <span>UTF-8</span>
        </div>
      </div>
    </div>
  );
}
