import { useEffect, useRef, useState } from "react";
import { CloseIcon, QrAppIcon, UacShieldIcon } from "../icons";
import { Win11Button } from "../win11/Button";

interface Props {
  dontAskAgain: boolean;
  onYes: () => void;
  onNo: () => void;
}

/** Confirmation #2 — User Account Control, because of course. */
export function UacDialog({ dontAskAgain, onYes, onNo }: Props) {
  const [details, setDetails] = useState(false);
  const [cert, setCert] = useState(false);
  const [notif, setNotif] = useState(false);
  const noRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    noRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onNo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNo]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 font-sans">
      {/* the "secure desktop" dim */}
      <div className="absolute inset-0 animate-smoke-in bg-black/55" />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="uac-title"
        className="relative w-full max-w-[456px] animate-dialog-in overflow-hidden rounded-lg border border-black/10 bg-white text-black/90 shadow-[0_32px_64px_rgba(0,0,0,0.32),0_2px_21px_rgba(0,0,0,0.24)]"
      >
        {/* title bar */}
        <div className="flex items-center justify-between pl-4 pr-1 pt-1">
          <div className="flex items-center gap-2 pt-1 text-[12px] leading-4 text-black/75">
            <UacShieldIcon className="h-4 w-4" />
            User Account Control
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onNo}
            className="flex h-8 w-11 items-center justify-center rounded-[4px] text-black/80 transition-colors duration-[83ms] hover:bg-[#C42B1C] hover:text-white active:bg-[#C42B1C]/90"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 pb-6 pt-3">
          <h2 id="uac-title" className="font-display text-[20px] font-semibold leading-7">
            Do you want to allow this user to claim they scanned the QR code?
          </h2>

          {dontAskAgain && (
            <p className="mt-2 text-[14px] leading-5 text-black/60">
              You asked us not to ask again. We're asking again.
            </p>
          )}

          <div className="mt-5 flex items-center gap-3">
            <QrAppIcon className="h-8 w-8 shrink-0" />
            <span className="text-[14px] font-semibold leading-5 [overflow-wrap:anywhere]">I_Scanned_The_QR_Code.exe</span>
          </div>

          <div className="mt-4 text-[14px] leading-6">
            <p>Verified publisher: Unknown</p>
            <p>File origin: Your imagination</p>
          </div>

          {details && (
            <div className="mt-3 animate-fade-in space-y-2 text-[13px] leading-5 text-black/70">
              <p className="[overflow-wrap:anywhere]">
                Program location: "C:\Users\You\Excuses\I_Scanned_The_QR_Code.exe" --watched-the-whole-thing
                --no-skipping --pinky-promise
              </p>
              <button
                type="button"
                onClick={() => setCert((v) => !v)}
                className="block cursor-pointer text-left text-[#005FB8] hover:underline"
              >
                Show information about the publisher's certificate
              </button>
              {cert && (
                <p className="animate-fade-in rounded-[4px] bg-black/[0.035] px-3 py-2">
                  Issued to: R. Astley · Issued: 1987 · Expires: Never gonna
                </p>
              )}
              <button
                type="button"
                onClick={() => setNotif((v) => !v)}
                className="block cursor-pointer text-left text-[#005FB8] hover:underline"
              >
                Change when these notifications appear
              </button>
              {notif && (
                <p className="animate-fade-in rounded-[4px] bg-black/[0.035] px-3 py-2">
                  They appear whenever HostileOS feels like it. This setting is managed by your trust issues.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setDetails((v) => !v)}
            className="mt-3 cursor-pointer text-[14px] leading-5 text-[#005FB8] hover:underline"
          >
            {details ? "Hide details" : "Show more details"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-black/[0.06] bg-[#F3F3F3] p-6">
          <Win11Button onClick={onYes}>Yes</Win11Button>
          <Win11Button ref={noRef} variant="accent" onClick={onNo}>
            No
          </Win11Button>
        </div>
      </div>
    </div>
  );
}
