import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "../../utils/cn";
import { HistoryIcon, MenuIcon } from "../icons";
import { Win11Button } from "../win11/Button";

type Operator = "+" | "-";

interface HistoryItem {
  id: number;
  expr: string;
  result: number;
  clicks: number;
}

const COOLDOWN_WINDOW_MS = 2200;
const COOLDOWN_THRESHOLD = 14;
const COOLDOWN_DURATION_MS = 650;

const COMPUTE_LABELS = [
  "Counting on fingers…",
  "Double-checking your clicks…",
  "Consulting an abacus…",
  "Carrying the one (slowly)…",
];

function opSymbol(op: Operator) {
  return op === "+" ? "+" : "−";
}

export function Countulator() {
  const [current, setCurrent] = useState(0);
  const [stored, setStored] = useState<number | null>(null);
  const [op, setOp] = useState<Operator | null>(null);
  const [expression, setExpression] = useState("");
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [sessionClicks, setSessionClicks] = useState(0);
  const [totalClicks, setTotalClicks] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Subtle frustration #1: brief overheat cooldown on rapid-fire spam clicking
  const [coolingDown, setCoolingDown] = useState(false);
  const recentClicksRef = useRef<number[]>([]);
  const cooldownTimerRef = useRef<number>(0);

  // Subtle frustration #2: suspicious double-check + tiny thinking bar on "="
  const [confirming, setConfirming] = useState(false);
  const [computing, setComputing] = useState(false);
  const [computeLabel, setComputeLabel] = useState(COMPUTE_LABELS[0]);
  const computeTimerRef = useRef<number>(0);
  const noteTimerRef = useRef<number>(0);
  const computeIdxRef = useRef(0);
  const histIdRef = useRef(1);
  const keepBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(
    () => () => {
      window.clearTimeout(cooldownTimerRef.current);
      window.clearTimeout(computeTimerRef.current);
      window.clearTimeout(noteTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (confirming) keepBtnRef.current?.focus();
  }, [confirming]);

  const flashNote = (msg: string, ms = 3000) => {
    setNote(msg);
    window.clearTimeout(noteTimerRef.current);
    noteTimerRef.current = window.setTimeout(() => setNote(null), ms);
  };

  const handlePlusOne = () => {
    if (coolingDown || computing || confirming) return;

    if (justEvaluated) {
      setStored(null);
      setOp(null);
      setExpression("");
      setCurrent(1);
      setJustEvaluated(false);
      setSessionClicks(1);
    } else {
      setCurrent((c) => c + 1);
      setSessionClicks((c) => c + 1);
    }
    setTotalClicks((c) => c + 1);

    // Check rapid-fire rate
    const now = performance.now();
    const recent = recentClicksRef.current.filter((t) => now - t < COOLDOWN_WINDOW_MS);
    recent.push(now);
    recentClicksRef.current = recent;

    if (recent.length >= COOLDOWN_THRESHOLD) {
      recentClicksRef.current = [];
      setCoolingDown(true);
      flashNote("Button overheated. Briefly cooling down…", 1600);
      window.clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = window.setTimeout(() => {
        setCoolingDown(false);
      }, COOLDOWN_DURATION_MS);
    }
  };

  const handleOperator = (nextOp: Operator) => {
    if (computing || confirming) return;
    if (stored !== null && op !== null && !justEvaluated) {
      const chained = op === "+" ? stored + current : stored - current;
      setStored(chained);
      setOp(nextOp);
      setCurrent(0);
      setExpression(`${chained} ${opSymbol(nextOp)}`);
    } else {
      setStored(current);
      setOp(nextOp);
      setCurrent(0);
      setJustEvaluated(false);
      setExpression(`${current} ${opSymbol(nextOp)}`);
    }
  };

  const handleEqualsClick = () => {
    if (computing || confirming) return;
    if (stored === null || op === null) {
      flashNote("Nothing to compute yet. Keep clicking [+1].", 2200);
      return;
    }
    setConfirming(true);
  };

  const executeEquals = () => {
    if (stored === null || op === null) {
      setConfirming(false);
      return;
    }
    const lhs = stored;
    const rhs = current;
    const activeOp = op;
    const clicksUsed = sessionClicks;
    const label = COMPUTE_LABELS[computeIdxRef.current++ % COMPUTE_LABELS.length];

    setConfirming(false);
    setComputing(true);
    setComputeLabel(label);

    window.clearTimeout(computeTimerRef.current);
    computeTimerRef.current = window.setTimeout(() => {
      const result = activeOp === "+" ? lhs + rhs : lhs - rhs;
      const exprText = `${lhs} ${opSymbol(activeOp)} ${rhs} =`;
      setCurrent(result);
      setStored(null);
      setOp(null);
      setExpression(exprText);
      setJustEvaluated(true);
      setComputing(false);
      setHistory((prev) => [
        { id: histIdRef.current++, expr: exprText, result, clicks: clicksUsed },
        ...prev.slice(0, 14),
      ]);
      if (clicksUsed >= 10) {
        flashNote(`Done. That took ${clicksUsed} handcrafted clicks.`, 3400);
      }
    }, 850);
  };

  const handleClear = () => {
    if (computing) return;
    const hadWork = current >= 5 || (stored !== null && Math.abs(stored) >= 5);
    setConfirming(false);
    setCurrent(0);
    setStored(null);
    setOp(null);
    setExpression("");
    setJustEvaluated(false);
    setSessionClicks(0);
    if (hadWork) {
      flashNote("Cleared immediately. (We only double-check =.)", 3200);
    } else {
      setNote(null);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === "r" || k === "b" || k === "l") return;
    }
    if (e.key === "Escape" && confirming) {
      e.stopPropagation();
      setConfirming(false);
      return;
    }
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      flashNote("Digit keys are disabled. Please click [+1].", 2200);
    }
  };

  const displayStr = String(current);
  const displaySize =
    displayStr.length > 9 ? "text-[28px]" : displayStr.length > 6 ? "text-[36px]" : "text-[46px]";

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative flex h-full flex-col bg-[#F3F3F3] text-black/90 outline-none"
      onClick={() => menuOpen && setMenuOpen(false)}
    >
      {/* Calculator header (matches Win11 Calculator) */}
      <div className="flex h-10 shrink-0 items-center justify-between px-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
              setHistoryOpen(false);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-black/[0.06]"
          >
            <MenuIcon className="h-4 w-4" />
          </button>
          <span className="font-display text-[17px] font-semibold">Standard</span>
          <span className="ml-1 rounded bg-black/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-black/55">
            Countulator
          </span>
        </div>
        <button
          type="button"
          aria-label="History"
          onClick={() => {
            setHistoryOpen((v) => !v);
            setMenuOpen(false);
          }}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-black/[0.06]",
            historyOpen && "bg-black/[0.08]",
          )}
        >
          <HistoryIcon className="h-4 w-4" />
        </button>
      </div>

      {/* Snarky mode menu */}
      {menuOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute left-2 top-10 z-20 w-56 animate-fade-in rounded-lg border border-black/10 bg-white/97 p-1.5 text-[12.5px] shadow-[0_12px_32px_rgba(0,0,0,0.22)] backdrop-blur-xl"
        >
          <div className="rounded-[4px] bg-[#005FB8]/[0.08] px-3 py-2 font-medium text-[#005FB8]">
            Standard (Countulator)
          </div>
          <div className="px-3 py-2 text-black/40">Scientific (locked: 10,000 clicks)</div>
          <div className="px-3 py-2 text-black/40">Programmer (just click in binary)</div>
          <div className="mt-1 border-t border-black/10 px-3 py-1.5 text-[11px] text-black/50 tabular-nums">
            Lifetime [+1] clicks: {totalClicks}
          </div>
        </div>
      )}

      {/* Readout */}
      <div className="flex shrink-0 flex-col items-end justify-end px-4 pb-3 pt-2">
        <div className="h-5 text-[13px] tabular-nums text-black/55">{expression}</div>
        <div className={cn("font-display font-semibold leading-tight tracking-tight tabular-nums", displaySize)}>
          {computing ? "…" : displayStr}
        </div>
        <div className="mt-1 flex h-4 w-full items-center justify-between text-[11px]">
          <span className="tabular-nums text-black/40">Clicks: {totalClicks}</span>
          <span className={cn("truncate pl-2", note ? "text-[#005FB8]" : "text-black/35")}>
            {computing ? computeLabel : note ?? "No 0–9 keys. Good luck."}
          </span>
        </div>
      </div>

      {/* Computing progress bar */}
      <div className="h-[3px] w-full shrink-0 overflow-hidden bg-transparent">
        {computing && (
          <div className="h-full w-full animate-pulse bg-[#005FB8]" />
        )}
      </div>

      {/* Button grid: ONE giant [+1] + basic operators (C, −, +, =) */}
      <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-4 gap-1.5 p-2 pt-1">
        {/* Giant [+1] tile spanning 3 cols x 4 rows */}
        <button
          type="button"
          onClick={handlePlusOne}
          disabled={coolingDown || computing || confirming}
          className={cn(
            "relative col-span-3 row-span-4 flex flex-col items-center justify-center overflow-hidden rounded-[6px] border transition-all duration-[70ms] outline-none",
            coolingDown
              ? "border-[#C98A00]/35 bg-[#FFF8E1] text-[#8A5F00]"
              : "border-black/[0.08] border-b-black/[0.18] bg-white text-black/90 hover:bg-[#FCFCFC] active:scale-[0.985] active:border-b-black/[0.08] active:bg-[#F2F2F2]",
            (computing || confirming) && "opacity-60",
          )}
        >
          <span className="font-display text-[56px] font-semibold leading-none tracking-tight tabular-nums">
            +1
          </span>
          <span className="mt-2.5 text-[12px] text-black/45">
            {coolingDown ? "Cooling down…" : "Click once per integer"}
          </span>
          {current > 0 && !justEvaluated && !coolingDown && (
            <span className="mt-1 rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[11px] tabular-nums text-black/50">
              Current entry: {current}
            </span>
          )}
          {coolingDown && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-1 origin-left animate-cooldown-shrink bg-[#C98A00]/70"
            />
          )}
        </button>

        {/* Right operator column */}
        <button
          type="button"
          onClick={handleClear}
          disabled={computing}
          title="Clear (instant, no undo)"
          className="flex items-center justify-center rounded-[6px] border border-black/[0.07] border-b-black/[0.15] bg-[#F9F9F9] text-[16px] font-medium text-black/85 transition-colors hover:bg-[#FDE7E9] hover:text-[#A4262C] active:bg-[#F8D7DA] disabled:opacity-50"
        >
          C
        </button>
        <button
          type="button"
          onClick={() => handleOperator("-")}
          disabled={computing || confirming}
          aria-label="Subtract"
          className={cn(
            "flex items-center justify-center rounded-[6px] border text-[22px] font-normal transition-colors disabled:opacity-50",
            op === "-" && !justEvaluated
              ? "border-[#005FB8]/40 bg-[#E6F1FB] text-[#005FB8]"
              : "border-black/[0.07] border-b-black/[0.15] bg-[#F9F9F9] text-black/85 hover:bg-white active:bg-[#EFEFEF]",
          )}
        >
          −
        </button>
        <button
          type="button"
          onClick={() => handleOperator("+")}
          disabled={computing || confirming}
          aria-label="Add"
          className={cn(
            "flex items-center justify-center rounded-[6px] border text-[22px] font-normal transition-colors disabled:opacity-50",
            op === "+" && !justEvaluated
              ? "border-[#005FB8]/40 bg-[#E6F1FB] text-[#005FB8]"
              : "border-black/[0.07] border-b-black/[0.15] bg-[#F9F9F9] text-black/85 hover:bg-white active:bg-[#EFEFEF]",
          )}
        >
          +
        </button>
        <button
          type="button"
          onClick={handleEqualsClick}
          disabled={computing || confirming}
          aria-label="Equals"
          className="flex items-center justify-center rounded-[6px] border border-[#0E6AC2] border-b-[#003E7A] bg-[#005FB8] text-[22px] font-medium text-white transition-colors hover:bg-[#1A6DBE] active:bg-[#3279C2] disabled:opacity-50"
        >
          =
        </button>
      </div>

      {/* Inline Win11 double-check confirmation when pressing "=" */}
      {confirming && stored !== null && op !== null && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 p-4 animate-smoke-in">
          <div className="w-full max-w-[290px] animate-dialog-in overflow-hidden rounded-lg border border-black/10 bg-white shadow-[0_20px_48px_rgba(0,0,0,0.28)]">
            <div className="px-4 pb-4 pt-4">
              <h3 className="font-display text-[15px] font-semibold">Double-check calculation</h3>
              <p className="mt-1.5 text-[12.5px] leading-4 text-black/75">
                Compute{" "}
                <span className="font-semibold tabular-nums">
                  {stored} {opSymbol(op)} {current}
                </span>
                ? Are you sure you didn't accidentally misclick <span className="font-semibold">[+1]</span> by one?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5 border-t border-black/[0.06] bg-[#F3F3F3] p-3">
              <Win11Button onClick={executeEquals} className="min-w-0 text-[12.5px]">
                Yes, compute
              </Win11Button>
              <Win11Button
                ref={keepBtnRef}
                variant="accent"
                onClick={() => setConfirming(false)}
                className="min-w-0 text-[12.5px]"
              >
                Wait, check
              </Win11Button>
            </div>
          </div>
        </div>
      )}

      {/* History drawer */}
      {historyOpen && (
        <div className="absolute inset-x-0 bottom-0 top-10 z-20 flex animate-rise-in flex-col border-t border-black/10 bg-[#F9F9F9]/97 p-3 backdrop-blur-xl">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[13px] font-semibold">History</span>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="rounded px-2 py-0.5 text-[11.5px] text-[#005FB8] hover:bg-black/[0.05]"
            >
              Done
            </button>
          </div>
          {history.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-center text-[12.5px] text-black/45">
              There's no history yet.
              <br />
              Start clicking [+1].
            </div>
          ) : (
            <div className="flex-1 space-y-2 overflow-y-auto">
              {history.map((h) => (
                <div key={h.id} className="rounded-[4px] bg-white px-3 py-2 text-right shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                  <div className="text-[11.5px] tabular-nums text-black/50">{h.expr}</div>
                  <div className="font-display text-[20px] font-semibold leading-6 tabular-nums">{h.result}</div>
                  <div className="text-[10.5px] tabular-nums text-black/35">{h.clicks} clicks spent</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
