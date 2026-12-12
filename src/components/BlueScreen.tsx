import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ConfirmScanDialog } from "./dialogs/ConfirmScanDialog";
import { UacDialog } from "./dialogs/UacDialog";

const RICKROLL_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const BSOD_BLUE = "#0078D7";

const STOP_CODES = [
  { code: "CRITICAL_PROCESS_SUCCEEDED", failed: "teamwork.sys" },
  { code: "UNEXPECTED_SUCCESS_EXCEPTION", failed: "the_other_four_dots.sys" },
  { code: "PROGRESS_EXCEEDED_99_PERCENT", failed: "patience.dll" },
  { code: "DOT_ABANDONMENT_DETECTED", failed: "loyalty.sys" },
  { code: "IRQL_NOT_LESS_OR_EQUAL_TO_99", failed: "lone_dot.sys" },
];

interface Props {
  onConfirmed: () => void;
}

export function BlueScreen({ onConfirmed }: Props) {
  const [stop] = useState(() => STOP_CODES[Math.floor(Math.random() * STOP_CODES.length)]);
  const [percent, setPercent] = useState(0);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [elapsed, setElapsed] = useState(0);
  const [dontAskAgain, setDontAskAgain] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const shownAt = useRef(0);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  // "Collecting error info" — climbs in uneven jumps, then sticks at 99%. Naturally.
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setPercent((p) => (p >= 99 ? p : Math.min(99, p + 1 + Math.floor(Math.random() * (p < 20 ? 5 : 9)))));
      timer = window.setTimeout(tick, 450 + Math.random() * 1100);
    };
    timer = window.setTimeout(tick, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const openFirstConfirmation = () => {
    setElapsed(Math.max(0, Math.round((performance.now() - shownAt.current) / 1000)));
    setStep(1);
  };

  const backToBlueScreen = useCallback(() => {
    setStep(0);
    requestAnimationFrame(() => buttonRef.current?.focus());
  }, []);

  const confirmFirst = useCallback(() => setStep(2), []);

  const confirmSecond = useCallback(() => {
    setStep(0);
    setPercent(100);
    setRestarting(true);
  }, []);

  useEffect(() => {
    if (!restarting) return;
    const id = window.setTimeout(onConfirmed, 1300);
    return () => window.clearTimeout(id);
  }, [restarting, onConfirmed]);

  return (
    <div className="fixed inset-0 overflow-y-auto font-sans text-white" style={{ backgroundColor: BSOD_BLUE }}>
      <main className="min-h-full pb-[8vh] pl-[clamp(24px,10.5vw,230px)] pr-6 pt-[clamp(32px,min(12.5vh,9vw),176px)]">
        <div
          aria-hidden="true"
          className="text-[clamp(72px,min(14.5vh,11vw),172px)] font-light leading-none tracking-[-0.02em]"
        >
          :(
        </div>

        <p className="mt-[clamp(20px,4.6vh,54px)] max-w-[26.5em] text-[clamp(19px,min(3.05vh,2.4vw),33px)] font-[350] leading-[1.38]">
          Your PC ran into a problem: it actually finished loading. We're just collecting some error info, and then
          you'll restart it for us.
        </p>

        <p className="mt-[clamp(16px,4vh,46px)] text-[clamp(19px,min(3.05vh,2.4vw),33px)] font-[350] tabular-nums">
          {percent}% complete
        </p>

        <section className="mt-[clamp(24px,5.4vh,62px)] flex flex-wrap items-start gap-x-[clamp(14px,1.45vw,26px)] gap-y-4">
          <div
            className="shrink-0 bg-white"
            style={{ width: "clamp(96px, 13vh, 146px)", height: "clamp(96px, 13vh, 146px)" }}
          >
            <QRCodeSVG
              value={RICKROLL_URL}
              size={256}
              level="L"
              marginSize={2}
              bgColor="#FFFFFF"
              fgColor={BSOD_BLUE}
              title="Scan to fix this issue"
              style={{ display: "block", width: "100%", height: "100%" }}
            />
          </div>

          <div className="min-w-[220px] max-w-[42em] flex-1 text-[clamp(12.5px,1.62vh,18px)] leading-[1.45]">
            <p>
              To fix this issue and restart, scan the QR code with your phone and watch the entire fix. Skipping ahead
              voids your warranty.
            </p>
            <p className="mt-[1.1em]">If you call a support person, they will laugh. Give them this info:</p>
            <p>Stop code: {stop.code}</p>
            <p>What failed: {stop.failed}</p>

            <button
              ref={buttonRef}
              type="button"
              onClick={openFirstConfirmation}
              disabled={restarting}
              className="mt-[clamp(14px,2.4vh,26px)] inline-flex h-8 items-center rounded-[4px] border border-white/80 bg-white/[0.08] px-4 text-[14px] leading-5 text-white outline-none transition-colors duration-[83ms] hover:bg-white/[0.16] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-white active:bg-white/[0.04] active:text-white/80 disabled:opacity-50"
            >
              I Scanned the QR Code
            </button>
          </div>
        </section>
      </main>

      {step === 1 && (
        <ConfirmScanDialog
          elapsedSeconds={elapsed}
          dontAskAgain={dontAskAgain}
          onDontAskAgainChange={setDontAskAgain}
          onYes={confirmFirst}
          onNo={backToBlueScreen}
        />
      )}
      {step === 2 && <UacDialog dontAskAgain={dontAskAgain} onYes={confirmSecond} onNo={backToBlueScreen} />}
    </div>
  );
}
