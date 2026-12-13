import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../../utils/cn";
import {
  BackspaceIcon,
  BatteryIcon,
  ChatIcon,
  MicOffIcon,
  PersonGlyph,
  PhoneCallIcon,
  PhoneOffIcon,
  PhotosIcon,
  SearchIcon,
  WifiIcon,
} from "../icons";

interface Contact {
  name: string;
  digits: string;
  note: string;
  initials: string;
  color: string;
  script: string[];
}

interface CallLogEntry {
  id: number;
  name: string;
  digits: string;
  meta: string;
}

const CONTACTS: Contact[] = [
  {
    name: "Voicemail",
    digits: "404",
    note: "Quick dial · 3 digits",
    initials: "VM",
    color: "#005FB8",
    script: [
      "You have 0 new voicemails and 14 unresolved feelings.",
      "To delete your regrets, press 9.",
      "Oh right — you don't have a 9 key. Goodbye.",
    ],
  },
  {
    name: "Time & Temp",
    digits: "808",
    note: "Automated · 3 digits",
    initials: "TT",
    color: "#0F7B6C",
    script: [
      "At the tone, the time will be: later than when you started doing math to call us.",
      "Current temperature: 21°C. Mild. Untrustworthy.",
      "*beep*",
    ],
  },
  {
    name: "Your Own Number",
    digits: "123",
    note: "Don't do it · 3 digits",
    initials: "ME",
    color: "#6B5B95",
    script: [
      "Hello? …Wait.",
      "You called yourself. On purpose. Using arithmetic.",
      "Please step away from the computer and hydrate.",
    ],
  },
  {
    name: "HostileOS Support",
    digits: "5550199",
    note: "Avg wait: 4 business years",
    initials: "HS",
    color: "#C42B1C",
    script: [
      "Thank you for calling HostileOS Support. Your call is very unimportant to us.",
      "You are caller number 4,092,118.",
      "[Hold music: aggressive silence]",
    ],
  },
  {
    name: "Mom",
    digits: "5550142",
    note: "Missed call (47)",
    initials: "MO",
    color: "#B45309",
    script: [
      "Hi sweetie! Why did it take you six minutes to dial my number?",
      "Are you eating enough? Also my printer says 'PC LOAD LETTER'.",
      "Hello? Are you still there? Don't hang up on your mother—",
    ],
  },
  {
    name: "Rick A.",
    digits: "5551987",
    note: "Never gonna hang up",
    initials: "RA",
    color: "#2B579A",
    script: [
      "We're no strangers to math…",
      "You know the rules, and so do I.",
      "Never gonna pick this up, never gonna hang this down— *click*",
    ],
  },
];

const GENERIC_SCRIPTS: string[][] = [
  [
    "Hello? Who is this?",
    "Wait — you multiplied and subtracted just to reach a random number?",
    "Honestly, I respect the commitment. *click*",
  ],
  [
    "The subscriber you have calculated is currently avoiding you.",
    "Please leave your equation after the tone.",
    "*tone intentionally omitted*",
  ],
  [
    "Pizza Planet! …Wait, no, this is a dry cleaner.",
    "Your math was off by at least two digits. Try dividing by 2 next time.",
  ],
];

const SHORT_SCRIPT = [
  "The number you dialed is suspiciously short.",
  "Did you run out of patience around digit two?",
  "Please hang up, do more math, and try again.",
];

interface MathOp {
  label: string;
  sub?: string;
  apply: (v: number) => number;
}

const MATH_OPS: MathOp[] = [
  { label: "+7", apply: (v) => v + 7 },
  { label: "−3", apply: (v) => v - 3 },
  { label: "×2", apply: (v) => v * 2 },
  { label: "+11", apply: (v) => v + 11 },
  { label: "−5", apply: (v) => v - 5 },
  { label: "÷2", sub: "floor", apply: (v) => Math.floor(v / 2) },
  { label: "+13", apply: (v) => v + 13 },
  { label: "−4", apply: (v) => v - 4 },
  { label: "×3", apply: (v) => v * 3 },
];

function formatDigits(d: string): string {
  if (d.length <= 3) return d;
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  if (d.length <= 10) return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Gentle Web Audio ringback helper (safely no-ops if audio is blocked). */
function createTonePlayer() {
  let ctx: AudioContext | null = null;
  let activeNodes: AudioNode[] = [];
  let timers: number[] = [];

  const stop = () => {
    timers.forEach((t) => window.clearTimeout(t));
    timers = [];
    for (const n of activeNodes) {
      try {
        if ("stop" in n && typeof (n as OscillatorNode).stop === "function") {
          (n as OscillatorNode).stop();
        }
        n.disconnect();
      } catch {
        // ignore already-stopped nodes
      }
    }
    activeNodes = [];
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  };

  const playDual = (f1: number, f2: number, durationMs: number, gainLevel = 0.03) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!ctx) ctx = new AudioCtx();
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.03);
      gain.gain.setValueAtTime(gainLevel, now + Math.max(0.04, durationMs / 1000 - 0.05));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
      gain.connect(ctx.destination);

      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sine";
      o2.type = "sine";
      o1.frequency.value = f1;
      o2.frequency.value = f2;
      o1.connect(gain);
      o2.connect(gain);
      o1.start(now);
      o2.start(now);
      o1.stop(now + durationMs / 1000 + 0.02);
      o2.stop(now + durationMs / 1000 + 0.02);
      activeNodes.push(o1, o2, gain);
    } catch {
      // Ignore audio errors in restricted environments
    }
  };

  const playRingSequence = () => {
    stop();
    // Tiny dial chirp, then two soft US-style ringback bursts
    playDual(697, 1209, 110, 0.022);
    timers.push(window.setTimeout(() => playDual(770, 1336, 110, 0.022), 160));
    timers.push(window.setTimeout(() => playDual(440, 480, 900, 0.025), 900));
    timers.push(window.setTimeout(() => playDual(440, 480, 900, 0.025), 2400));
  };

  return { playRingSequence, stop };
}

type NavTab = "calls" | "messages" | "photos";
type CallPhase = "idle" | "dialing" | "ringing" | "connected" | "ended";

interface Props {
  onToast: (msg: string) => void;
}

export function MathDial({ onToast }: Props) {
  const [tab, setTab] = useState<NavTab>("calls");
  const [digits, setDigits] = useState("");
  const [acc, setAcc] = useState(0);
  const [opsCount, setOpsCount] = useState(0);
  const [trail, setTrail] = useState<string[]>([]);
  const [target, setTarget] = useState<Contact | null>(CONTACTS[0]);
  const [log, setLog] = useState<CallLogEntry[]>([
    { id: 1, name: "Mom", digits: "5550142", meta: "Missed · Today, 9:14 AM" },
    { id: 2, name: "HostileOS Support", digits: "5550199", meta: "Dropped · Yesterday" },
  ]);
  const [callPhase, setCallPhase] = useState<CallPhase>("idle");
  const [callDigits, setCallDigits] = useState("");
  const [callContact, setCallContact] = useState<Contact | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [callLines, setCallLines] = useState<string[]>([]);
  const [muted, setMuted] = useState(false);

  const toneRef = useRef<ReturnType<typeof createTonePlayer> | null>(null);
  const callTimersRef = useRef<number[]>([]);
  const callIntervalRef = useRef<number | null>(null);
  const genericIdxRef = useRef(0);
  const logIdRef = useRef(10);

  const clearCallTimers = useCallback(() => {
    callTimersRef.current.forEach((t) => window.clearTimeout(t));
    callTimersRef.current = [];
    if (callIntervalRef.current !== null) {
      window.clearInterval(callIntervalRef.current);
      callIntervalRef.current = null;
    }
    toneRef.current?.stop();
  }, []);

  useEffect(() => {
    toneRef.current = createTonePlayer();
    return () => {
      clearCallTimers();
    };
  }, [clearCallTimers]);

  const canLockDigit = opsCount > 0 && acc >= 0 && acc <= 9 && digits.length < 12;

  const applyOp = (op: MathOp) => {
    if (callPhase !== "idle") return;
    setAcc((prev) => {
      const next = Math.max(-999, Math.min(999, op.apply(prev)));
      return next;
    });
    setOpsCount((n) => n + 1);
    setTrail((prev) => [...prev.slice(-4), op.label]);
  };

  const resetAcc = () => {
    setAcc(0);
    setOpsCount(0);
    setTrail([]);
  };

  const lockDigit = () => {
    if (!canLockDigit) return;
    setDigits((prev) => prev + String(acc));
    setAcc(0);
    setOpsCount(0);
    setTrail([]);
  };

  const removeLastDigit = () => {
    setDigits((prev) => prev.slice(0, -1));
  };

  const endCall = useCallback(
    (auto = false) => {
      clearCallTimers();
      if (callPhase === "idle") return;
      const duration = callPhase === "connected" ? formatTimer(callSeconds) : "Canceled";
      const label = callContact?.name ?? formatDigits(callDigits);
      const entryId = ++logIdRef.current;
      setLog((l) => [
        {
          id: entryId,
          name: label,
          digits: callDigits,
          meta: `${auto ? "Ended" : "Outgoing"} · ${duration}`,
        },
        ...l.slice(0, 9),
      ]);
      setCallPhase("idle");
      setCallLines([]);
      setCallSeconds(0);
      setMuted(false);
    },
    [callContact, callDigits, callPhase, callSeconds, clearCallTimers],
  );

  const startCall = () => {
    if (digits.length === 0 || callPhase !== "idle") return;
    const matched = CONTACTS.find((c) => c.digits === digits) ?? null;
    const script =
      matched?.script ??
      (digits.length < 3
        ? SHORT_SCRIPT
        : GENERIC_SCRIPTS[genericIdxRef.current++ % GENERIC_SCRIPTS.length]);

    setCallDigits(digits);
    setCallContact(matched);
    setCallPhase("dialing");
    setCallLines([]);
    setCallSeconds(0);
    setMuted(false);

    toneRef.current?.playRingSequence();

    callTimersRef.current.push(
      window.setTimeout(() => setCallPhase("ringing"), 850),
      window.setTimeout(() => {
        toneRef.current?.stop();
        setCallPhase("connected");
        callIntervalRef.current = window.setInterval(() => {
          setCallSeconds((s) => s + 1);
        }, 1000);
        script.forEach((line, idx) => {
          callTimersRef.current.push(
            window.setTimeout(() => {
              setCallLines((prev) => [...prev, line]);
            }, 450 + idx * 2100),
          );
        });
      }, 3600),
    );
  };

  const targetProgress = useMemo(() => {
    if (!target) return null;
    return Array.from(target.digits).map((ch, i) => ({
      ch,
      state: i >= digits.length ? (i === digits.length ? "next" : "pending") : digits[i] === ch ? "match" : "wrong",
    }));
  }, [target, digits]);

  return (
    <div className="flex h-full bg-[#F3F3F3] text-black/90">
      {/* Left Phone Link device sidebar */}
      <aside className="hidden w-[196px] shrink-0 flex-col border-r border-black/[0.07] bg-[#F3F3F3]/90 p-3 md:flex">
        <div className="rounded-lg border border-black/[0.06] bg-white/80 p-3">
          <div className="flex items-center gap-3">
            {/* Miniature phone preview */}
            <div className="relative h-14 w-8 shrink-0 overflow-hidden rounded-[6px] border border-black/25 bg-gradient-to-b from-[#40B6F7] to-[#0A5FC6] shadow-sm">
              <div className="mx-auto mt-1 h-0.5 w-3 rounded-full bg-black/40" />
              <div className="mt-2 text-center text-[7px] font-semibold text-white/95 tabular-nums">9:41</div>
              <div className="absolute inset-x-1.5 bottom-1 h-0.5 rounded-full bg-white/80" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold leading-4">HostilePhone</div>
              <div className="mt-1 flex items-center gap-1 text-[11px] text-[#0F7B0F]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0F7B0F]" />
                Connected
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-black/55">
                <WifiIcon className="h-3 w-3" />
                <BatteryIcon className="h-3 w-3 text-[#C42B1C]" />
                <span className="tabular-nums text-[#A4262C]">12%</span>
              </div>
            </div>
          </div>
        </div>

        <nav className="mt-3 flex flex-col gap-0.5 text-[13px]">
          {(
            [
              { id: "calls", label: "Calls", icon: PhoneCallIcon },
              { id: "messages", label: "Messages", icon: ChatIcon },
              { id: "photos", label: "Photos", icon: PhotosIcon },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  "relative flex h-9 items-center gap-2.5 rounded-[4px] px-3 text-left transition-colors",
                  active ? "bg-white/90 font-medium text-black/90 shadow-[0_1px_2px_rgba(0,0,0,0.06)]" : "text-black/70 hover:bg-black/[0.04]",
                )}
              >
                {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#005FB8]" />}
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto rounded-md bg-black/[0.035] p-2.5 text-[11px] leading-4 text-black/55">
          <span className="font-semibold text-black/70">MathDial™</span>
          <p className="mt-0.5">0–9 keypad removed to encourage mental agility.</p>
        </div>
      </aside>

      {/* Main content area */}
      {tab === "messages" ? (
        <div className="flex flex-1 flex-col bg-[#FAFAFA] p-5">
          <h2 className="font-display text-[18px] font-semibold">Messages</h2>
          <div className="mt-4 space-y-2">
            {[
              { from: "Mom", text: "Call me back! It's only 7 digits, how hard can it be?", time: "9:15 AM" },
              { from: "Carrier", text: "Your monthly plan now bills per arithmetic operation.", time: "Yesterday" },
              { from: "2FA Bot", text: "Your verification code is (7 × 2 − 5). Do not share.", time: "Mon" },
            ].map((m) => (
              <div key={m.from} className="rounded-md border border-black/[0.06] bg-white p-3">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="font-semibold">{m.from}</span>
                  <span className="text-[11px] text-black/45">{m.time}</span>
                </div>
                <p className="mt-1 text-[13px] text-black/70">{m.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-auto text-[12px] text-black/45">Replying requires switching to the Calls tab and doing math.</p>
        </div>
      ) : tab === "photos" ? (
        <div className="flex flex-1 flex-col items-center justify-center bg-[#FAFAFA] p-6 text-center">
          <PhotosIcon className="h-12 w-12 opacity-60" />
          <h2 className="mt-3 font-display text-[16px] font-semibold">Permission denied</h2>
          <p className="mt-1 max-w-[280px] text-[13px] text-black/55">
            Your phone declined to share photos. It said, "Not right now, I'm embarrassed."
          </p>
        </div>
      ) : (
        <div className="flex min-w-0 flex-1">
          {/* Middle pane: Contacts & Recent calls */}
          <div className="hidden min-w-0 flex-1 flex-col bg-[#FAFAFA] sm:flex">
            <div className="border-b border-black/[0.06] px-4 py-3">
              <h2 className="font-display text-[18px] font-semibold leading-6">Calls</h2>
              <div className="mt-2 flex h-8 items-center gap-2 rounded-[4px] border border-black/15 bg-white px-2.5 text-[12px] text-black/45">
                <SearchIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Tap-to-dial disabled. Pick a target:</span>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
              <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-black/45">
                Directory (click to set target)
              </div>
              <div className="space-y-0.5">
                {CONTACTS.map((c) => {
                  const selected = target?.digits === c.digits;
                  return (
                    <button
                      key={c.digits}
                      type="button"
                      onClick={() => {
                        setTarget(c);
                        onToast(`Target set: ${c.name} (${formatDigits(c.digits)}). Now build each digit with math.`);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-left transition-colors",
                        selected ? "bg-[#005FB8]/[0.09]" : "hover:bg-black/[0.04]",
                      )}
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                        style={{ backgroundColor: c.color }}
                      >
                        {c.initials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium leading-4">{c.name}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-black/50">{c.note}</span>
                      </span>
                      <span className="shrink-0 text-[12px] font-medium tabular-nums text-black/65">
                        {formatDigits(c.digits)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-black/45">
                Recent
              </div>
              <div className="space-y-0.5">
                {log.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-[4px] px-2.5 py-1.5 text-[12px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-black/80">{entry.name}</div>
                      <div className="truncate text-[11px] text-black/45">{entry.meta}</div>
                    </div>
                    <span className="ml-2 shrink-0 text-[11px] tabular-nums text-black/45">
                      {formatDigits(entry.digits)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right pane: MathDial keypad OR Active Call overlay */}
          <div className="relative flex w-full shrink-0 flex-col border-l border-black/[0.07] bg-white/85 sm:w-[296px]">
            {callPhase !== "idle" ? (
              /* Active Call UI */
              <div className="flex h-full flex-col items-center justify-between bg-gradient-to-b from-[#F5F9FD] to-[#EBF2FA] px-5 py-6 text-center">
                <div className="w-full">
                  <div className="text-[11.5px] font-medium uppercase tracking-wide text-[#005FB8]">
                    {callPhase === "dialing"
                      ? "Dialing…"
                      : callPhase === "ringing"
                        ? "Ringing…"
                        : `Connected · ${formatTimer(callSeconds)}`}
                  </div>

                  <div className="relative mx-auto mt-5 flex h-20 w-20 items-center justify-center">
                    {(callPhase === "dialing" || callPhase === "ringing") && (
                      <>
                        <span className="absolute inset-0 animate-call-ring rounded-full bg-[#005FB8]/30" />
                        <span
                          className="absolute inset-0 animate-call-ring rounded-full bg-[#005FB8]/25"
                          style={{ animationDelay: "0.7s" }}
                        />
                      </>
                    )}
                    <span
                      className="relative flex h-20 w-20 items-center justify-center rounded-full text-[22px] font-semibold text-white shadow-md"
                      style={{ backgroundColor: callContact?.color ?? "#005FB8" }}
                    >
                      {callContact ? callContact.initials : <PersonGlyph className="h-10 w-10" />}
                    </span>
                  </div>

                  <div className="mt-4 font-display text-[19px] font-semibold leading-6">
                    {callContact?.name ?? "Unknown Number"}
                  </div>
                  <div className="mt-0.5 text-[13px] tabular-nums text-black/55">{formatDigits(callDigits)}</div>
                </div>

                {/* Live automated response transcript */}
                <div className="my-3 w-full flex-1 overflow-y-auto rounded-lg border border-black/[0.07] bg-white/85 p-3 text-left text-[12.5px] leading-5 text-black/80">
                  {callPhase !== "connected" ? (
                    <span className="italic text-black/45">Waiting for the other end to regret picking up…</span>
                  ) : callLines.length === 0 ? (
                    <span className="italic text-black/45">Line open…</span>
                  ) : (
                    <div className="space-y-2">
                      {callLines.map((line, i) => (
                        <p key={i} className="animate-fade-in">
                          “{line}”
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* In-call controls */}
                <div className="flex w-full flex-col items-center gap-3">
                  {muted && (
                    <span className="text-[11px] text-black/50">Muted (we're still listening, though)</span>
                  )}
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setMuted((m) => !m)}
                      title="Mute"
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-full border transition-colors",
                        muted
                          ? "border-[#005FB8] bg-[#005FB8] text-white"
                          : "border-black/15 bg-white text-black/75 hover:bg-black/[0.04]",
                      )}
                    >
                      <MicOffIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => endCall(false)}
                      aria-label="End call"
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C42B1C] text-white shadow-md transition-colors hover:bg-[#A4262C] active:scale-95"
                    >
                      <PhoneOffIcon className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToast("Keypad requested. Still no 0–9 buttons. Nice try.")}
                      title="Keypad"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-black/15 bg-white text-[11px] font-semibold text-black/75 hover:bg-black/[0.04]"
                    >
                      #?
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* MathDial keypad */
              <div className="flex h-full flex-col px-4 py-3">
                {/* Composed phone number readout */}
                <div className="flex items-center justify-between border-b border-black/[0.08] pb-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-[10.5px] uppercase tracking-wide text-black/45">Number to call</div>
                    <div
                      className={cn(
                        "h-8 truncate font-display text-[22px] font-semibold leading-8 tabular-nums",
                        digits ? "text-black/90" : "text-black/25",
                      )}
                    >
                      {digits ? formatDigits(digits) : "— — —"}
                    </div>
                  </div>
                  {digits.length > 0 && (
                    <div className="ml-1 flex shrink-0 items-center gap-0.5">
                      {digits.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => setDigits("")}
                          className="rounded-[4px] px-1.5 py-1 text-[11px] text-black/50 hover:bg-black/[0.06] hover:text-black/80"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Remove last digit"
                        onClick={removeLastDigit}
                        className="flex h-8 w-8 items-center justify-center rounded-[4px] text-black/60 hover:bg-black/[0.06]"
                      >
                        <BackspaceIcon className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Optional target tracker */}
                {target && targetProgress && (
                  <div className="mt-2 flex items-center justify-between rounded-[4px] bg-[#F3F8FD] px-2.5 py-1 text-[11px]">
                    <span className="truncate text-black/60">Goal: {target.name}</span>
                    <span className="ml-2 flex items-center gap-0.5 font-mono font-semibold tabular-nums">
                      {targetProgress.map((d, i) => (
                        <span
                          key={i}
                          className={cn(
                            "rounded px-0.5",
                            d.state === "match" && "text-[#0F7B0F]",
                            d.state === "wrong" && "bg-[#FDE7E9] text-[#C42B1C]",
                            d.state === "next" && "bg-[#005FB8] text-white",
                            d.state === "pending" && "text-black/35",
                          )}
                        >
                          {d.ch}
                        </span>
                      ))}
                    </span>
                  </div>
                )}

                {/* Current digit accumulator */}
                <div className="mt-2.5 rounded-md border border-black/[0.08] bg-[#F7F7F7] px-3 py-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] text-black/50">Build next digit (0–9)</span>
                    <span className="truncate pl-2 text-[10.5px] tabular-nums text-black/40">
                      {trail.length > 0 ? trail.join(" ") : "Start at 0"}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between">
                    <span
                      className={cn(
                        "font-display text-[28px] font-semibold leading-8 tabular-nums",
                        canLockDigit
                          ? "text-[#005FB8]"
                          : acc < 0 || acc > 9
                            ? "text-[#A4262C]"
                            : "text-black/80",
                      )}
                    >
                      {acc}
                    </span>
                    <span className="text-[11px] text-black/50">
                      {canLockDigit
                        ? "Ready to lock"
                        : opsCount === 0
                          ? "Apply an op"
                          : "Must be 0–9"}
                    </span>
                  </div>
                </div>

                {/* 3x3 Math operation buttons (NO 0–9 keys!) */}
                <div className="mt-2.5 grid flex-1 grid-cols-3 gap-1.5">
                  {MATH_OPS.map((op) => (
                    <button
                      key={op.label}
                      type="button"
                      onClick={() => applyOp(op)}
                      className="flex flex-col items-center justify-center rounded-[6px] border border-black/[0.07] border-b-black/[0.15] bg-white text-[17px] font-medium text-black/85 transition-colors duration-[70ms] hover:bg-[#F3F8FD] hover:border-[#005FB8]/30 active:scale-[0.97] active:bg-[#E6F1FB]"
                    >
                      <span className="leading-none tabular-nums">{op.label}</span>
                      {op.sub && <span className="mt-0.5 text-[9.5px] font-normal text-black/40">{op.sub}</span>}
                    </button>
                  ))}
                </div>

                {/* Reset + Lock digit row */}
                <div className="mt-2 grid grid-cols-[1fr_1.6fr] gap-1.5">
                  <button
                    type="button"
                    onClick={resetAcc}
                    disabled={opsCount === 0 && acc === 0}
                    className="h-9 rounded-[4px] border border-black/[0.08] border-b-black/[0.16] bg-white text-[12.5px] text-black/80 transition-colors hover:bg-[#F9F9F9] disabled:opacity-45"
                  >
                    Reset to 0
                  </button>
                  <button
                    type="button"
                    onClick={lockDigit}
                    disabled={!canLockDigit}
                    className={cn(
                      "h-9 rounded-[4px] border text-[12.5px] font-semibold transition-colors",
                      canLockDigit
                        ? "border-[#0E6AC2] border-b-[#003E7A] bg-[#005FB8] text-white hover:bg-[#1A6DBE]"
                        : "border-black/[0.07] bg-black/[0.04] text-black/35",
                    )}
                  >
                    {canLockDigit ? `Lock digit "${acc}"` : "Lock digit"}
                  </button>
                </div>

                {/* Call button */}
                <button
                  type="button"
                  onClick={startCall}
                  disabled={digits.length === 0}
                  className={cn(
                    "mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold transition-all",
                    digits.length > 0
                      ? "bg-[#107C10] text-white shadow-sm hover:bg-[#0E6B0E] active:scale-[0.99]"
                      : "bg-black/[0.07] text-black/35",
                  )}
                >
                  <PhoneCallIcon className="h-4 w-4" />
                  Call {digits ? formatDigits(digits) : ""}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
