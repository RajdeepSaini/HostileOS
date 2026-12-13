import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "../../../utils/cn";
import {
  BroomIcon,
  CloseIcon,
  DllIcon,
  DocumentIcon,
  DriveIcon,
  FolderIcon,
  GlobeIcon,
  PhotosIcon,
  RecycleBinFullIcon,
  UacShieldIcon,
  VideoIcon,
  WarningIcon,
} from "../../icons";
import { Win11Button } from "../../win11/Button";
import { getPleas, type FsNode } from "./fsData";

export function renderFsNodeIcon(node: FsNode, className = "h-5 w-5") {
  switch (node.kind) {
    case "folder":
      return <FolderIcon className={className} />;
    case "image":
      return <PhotosIcon className={className} />;
    case "video":
      return <VideoIcon className={className} />;
    case "dll":
    case "sys":
      return <DllIcon className={className} />;
    case "url":
      return <GlobeIcon className={cn(className, "text-[#005FB8]")} />;
    default:
      return <DocumentIcon className={className} />;
  }
}

/* ── 1. Nested / Stacked UAC Loop (3–4 layers) ─────────────────────── */

export interface UacRequest {
  actionLabel: string;
  programName: string;
  onApprove: () => void;
  onDeny?: () => void;
}

interface UacLayer {
  heading: string;
  program: string;
  publisher: string;
  origin: string;
  detail: string;
  swapButtons?: boolean;
}

function buildUacLayers(req: UacRequest): UacLayer[] {
  return [
    {
      heading: `Do you want to allow this app to ${req.actionLabel}?`,
      program: req.programName,
      publisher: "HostileOS Operating System (self-verified)",
      origin: "Hard drive on this computer (barely)",
      detail: `Program location: "C:\\Windows\\${req.programName}" --please --pretty-please`,
    },
    {
      heading: "Do you want to allow HostileOS to ask you if you want to allow HostileOS?",
      program: "ConsentPromptWrapper.exe",
      publisher: "Department of Redundancy Department",
      origin: "The previous dialog box",
      detail: "This prompt is strictly required to verify that your previous click wasn't a sneeze.",
    },
    {
      heading: "Allow User Account Control to audit the User Account Control prompt underneath this one?",
      program: "UAC_Supervisor_v2.exe",
      publisher: "Unknown (looks trustworthy in a suit)",
      origin: "Trust issues",
      detail: "Note: 'Yes' and 'No' swapped sides on this layer to confirm you are still reading.",
      swapButtons: true,
    },
    {
      heading: "Final check: Are you emotionally prepared to be your own Administrator?",
      program: "AreYouSureThough.exe",
      publisher: "Your Conscience",
      origin: "Deep down inside",
      detail: "Approving this prompt grants temporary access and zero warranty. We will still judge you.",
    },
  ];
}

export function StackedUacModal({ request, onClose }: { request: UacRequest; onClose: () => void }) {
  const layers = useMemo(() => buildUacLayers(request), [request]);
  const [step, setStep] = useState(0);
  const [showDetails, setShowDetails] = useState(false);

  const handleYes = () => {
    setShowDetails(false);
    if (step < layers.length - 1) {
      setStep((s) => s + 1);
    } else {
      onClose();
      request.onApprove();
    }
  };

  const handleNo = () => {
    onClose();
    request.onDeny?.();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        request.onDeny?.();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose, request]);

  // Render all layers up to `step` stacked slightly offset so the user literally sees the pile-up!
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 font-sans">
      <div
        className="absolute inset-0 animate-smoke-in transition-colors duration-200"
        style={{ backgroundColor: `rgba(0,0,0,${Math.min(0.78, 0.5 + step * 0.08)})` }}
      />
      <div className="relative flex w-full max-w-[468px] items-center justify-center">
        {layers.slice(0, step + 1).map((layer, idx) => {
          const isTop = idx === step;
          const offset = (idx - step) * -14;
          const yesBtn = (
            <Win11Button key="yes" onClick={isTop ? handleYes : undefined} disabled={!isTop}>
              Yes
            </Win11Button>
          );
          const noBtn = (
            <Win11Button key="no" variant="accent" onClick={isTop ? handleNo : undefined} disabled={!isTop}>
              No
            </Win11Button>
          );
          return (
            <div
              key={idx}
              role={isTop ? "alertdialog" : undefined}
              aria-modal={isTop ? "true" : undefined}
              className={cn(
                "w-full max-w-[456px] overflow-hidden rounded-lg border border-black/15 bg-white text-black/90 shadow-[0_32px_64px_rgba(0,0,0,0.42)] transition-all duration-200",
                isTop ? "relative animate-dialog-in" : "pointer-events-none absolute opacity-85 brightness-[0.86]",
              )}
              style={{
                transform: isTop
                  ? `translate(${step * 8}px, ${step * 8}px)`
                  : `translate(${idx * 8 + offset * 0.25}px, ${idx * 8 - (step - idx) * 10}px) scale(${1 - (step - idx) * 0.025})`,
                zIndex: 10 + idx,
              }}
            >
              <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#E8F2FC] pl-4 pr-1 py-1">
                <div className="flex items-center gap-2 text-[12px] leading-4 text-black/80">
                  <UacShieldIcon className="h-4 w-4" />
                  <span>User Account Control</span>
                  <span className="rounded bg-[#005FB8]/12 px-1.5 py-0.5 text-[10.5px] font-medium text-[#004A8F]">
                    Prompt {idx + 1} of {layers.length}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={isTop ? handleNo : undefined}
                  className="flex h-7 w-10 items-center justify-center rounded-[4px] text-black/75 hover:bg-[#C42B1C] hover:text-white"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="px-6 pb-5 pt-4">
                <h2 className="font-display text-[19px] font-semibold leading-6">{layer.heading}</h2>
                <div className="mt-4 flex items-center gap-3">
                  <UacShieldIcon className="h-8 w-8 shrink-0" />
                  <span className="text-[13.5px] font-semibold [overflow-wrap:anywhere]">{layer.program}</span>
                </div>
                <div className="mt-3 space-y-0.5 text-[13px] leading-5 text-black/80">
                  <p>Verified publisher: {layer.publisher}</p>
                  <p>File origin: {layer.origin}</p>
                </div>

                {isTop && showDetails && (
                  <p className="mt-3 animate-fade-in rounded-[4px] bg-black/[0.04] px-3 py-2 text-[12px] leading-4 text-black/70">
                    {layer.detail}
                  </p>
                )}

                {isTop && (
                  <button
                    type="button"
                    onClick={() => setShowDetails((v) => !v)}
                    className="mt-3 cursor-pointer text-[13px] text-[#005FB8] hover:underline"
                  >
                    {showDetails ? "Hide details" : "Show more details"}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-black/[0.06] bg-[#F3F3F3] px-6 py-4">
                {layer.swapButtons ? [noBtn, yesBtn] : [yesBtn, noBtn]}
              </div>
            </div>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}

/* ── 2. Disk Cleanup (offers to delete System32!) ──────────────────── */

export function DiskCleanupModal({
  onClose,
  onTriggerSystem32Uac,
  onMinorClean,
}: {
  onClose: () => void;
  onTriggerSystem32Uac: () => void;
  onMinorClean: () => void;
}) {
  const [checked, setChecked] = useState({
    temp: true,
    thumbs: true,
    hopes: false,
    sys32: true,
  });

  const totalLabel = checked.sys32 ? "465.2 GB" : checked.temp || checked.thumbs ? "16 bytes" : "0 bytes";

  const handleOk = () => {
    if (checked.sys32) {
      onClose();
      onTriggerSystem32Uac();
    } else {
      onClose();
      onMinorClean();
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/25 p-4">
      <div className="w-full max-w-[400px] animate-dialog-in overflow-hidden rounded-lg border border-black/15 bg-white text-black/90 shadow-[0_24px_48px_rgba(0,0,0,0.28)]">
        <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#F3F3F3] pl-3 pr-1 py-1">
          <div className="flex items-center gap-2 text-[12px] font-medium">
            <BroomIcon className="h-4 w-4 text-[#005FB8]" />
            Disk Cleanup for Local Disk (C:)
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-9 items-center justify-center rounded-[4px] hover:bg-[#C42B1C] hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="p-4 text-[13px]">
          <div className="flex items-start gap-3">
            <DriveIcon danger className="mt-0.5 h-9 w-9 shrink-0" />
            <p className="leading-5 text-black/80">
              You can use Disk Cleanup to free up to <strong>465.2 GB</strong> of disk space on{" "}
              <strong>Local Disk (C:)</strong>.
            </p>
          </div>

          <div className="mt-3 text-[12px] font-semibold text-black/70">Files to delete:</div>
          <div className="mt-1.5 divide-y divide-black/[0.06] rounded-[4px] border border-black/15 bg-white">
            {[
              { key: "temp" as const, label: "Temporary Internet Files", size: "4 bytes" },
              { key: "thumbs" as const, label: "Thumbnails", size: "12 bytes" },
              { key: "hopes" as const, label: "User Hopes & Dreams", size: "0 bytes" },
              {
                key: "sys32" as const,
                label: "System32 (Recommended!)",
                size: "465.2 GB",
                danger: true,
              },
            ].map((row) => (
              <label
                key={row.key}
                className={cn(
                  "flex cursor-default items-center justify-between px-3 py-2 text-[12.5px] hover:bg-black/[0.03]",
                  row.danger && "bg-[#FDE7E9]/55",
                )}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked[row.key]}
                    onChange={(e) => setChecked((c) => ({ ...c, [row.key]: e.target.checked }))}
                    className="h-3.5 w-3.5 accent-[#005FB8]"
                  />
                  <span className={cn(row.danger && "font-semibold text-[#A4262C]")}>{row.label}</span>
                </span>
                <span className={cn("tabular-nums text-black/60", row.danger && "font-semibold text-[#A4262C]")}>
                  {row.size}
                </span>
              </label>
            ))}
          </div>

          <div className="mt-2.5 flex items-center justify-between text-[12px]">
            <span className="text-black/65">Total amount of disk space you gain:</span>
            <span className="font-semibold tabular-nums">{totalLabel}</span>
          </div>

          {checked.sys32 && (
            <div className="mt-3 flex items-start gap-2 rounded-[4px] border border-[#C42B1C]/25 bg-[#FDE7E9]/70 px-3 py-2 text-[11.5px] leading-4 text-[#8E1F14]">
              <WarningIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>System32</strong> contains pesky files like &ldquo;the operating system.&rdquo; Deleting it
                requires Administrator permission.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-black/[0.06] bg-[#F3F3F3] px-4 py-3">
          <Win11Button onClick={onTriggerSystem32Uac} className="min-w-0 gap-1.5 px-2.5 text-[12px]">
            <UacShieldIcon className="h-3.5 w-3.5" />
            Clean up system files
          </Win11Button>
          <div className="flex gap-2">
            <Win11Button variant="accent" onClick={handleOk} className="min-w-[76px] text-[12.5px]">
              OK
            </Win11Button>
            <Win11Button onClick={onClose} className="min-w-[76px] text-[12.5px]">
              Cancel
            </Win11Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 3. Emotional Deletion (Guilt-Trip Flow) ───────────────────────── */

export function GuiltDeleteModal({
  node,
  onConfirm,
  onCancel,
}: {
  node: FsNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [step, setStep] = useState(0);
  const pleas = getPleas(node);
  const faces = ["( •_•)", "( ; _ ; )", "( ╥_╥ )"];
  const confirmLabels = ["Delete anyway", "Still delete it", "I Am A Monster"];
  const cancelLabels = ["Keep file (be kind)", "Sorry, I'll keep you", "Spare its life"];

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-[430px] animate-dialog-in overflow-hidden rounded-lg border border-black/15 bg-white text-black/90 shadow-[0_24px_56px_rgba(0,0,0,0.3)]">
        <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#F3F3F3] pl-3 pr-1 py-1">
          <span className="text-[12px] font-medium">
            {step === 0 ? "Delete File" : step === 1 ? "Please Reconsider" : "Final Betrayal"}
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-7 w-9 items-center justify-center rounded-[4px] hover:bg-[#C42B1C] hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-start gap-4">
            <div className="flex shrink-0 flex-col items-center">
              <div className={cn("rounded-lg bg-black/[0.04] p-2.5", step >= 1 && "animate-plead-tremble")}>
                {renderFsNodeIcon(node, "h-10 w-10")}
              </div>
              <span className="mt-1.5 font-mono text-[11px] text-black/60">{faces[step]}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold leading-5 [overflow-wrap:anywhere]">{node.name}</div>
              <div className="mt-0.5 text-[11.5px] text-black/50">
                {node.typeLabel} · {node.sizeLabel || "Folder"} · Emotional attachment: {node.emotionalAttachment}%
              </div>
              <blockquote className="mt-3 rounded-[6px] border border-black/10 bg-[#F9F9F9] px-3 py-2.5 text-[13px] italic leading-5 text-black/85">
                &ldquo;{pleas[step]}&rdquo;
              </blockquote>
              <div className="mt-2.5 flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-colors",
                      i <= step ? (step === 2 ? "bg-[#C42B1C]" : "bg-[#D97706]") : "bg-black/10",
                    )}
                  />
                ))}
                <span className="ml-1 text-[10.5px] text-black/45">Guilt {step + 1}/3</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-black/[0.06] bg-[#F3F3F3] px-5 py-3.5">
          <Win11Button
            onClick={() => {
              if (step < 2) setStep((s) => s + 1);
              else onConfirm();
            }}
            className={cn(
              "min-w-0 px-3 text-[12.5px]",
              step === 2 && "border-[#C42B1C]/40 bg-[#FDE7E9] text-[#A4262C] hover:bg-[#FBD3D7]",
            )}
          >
            {confirmLabels[step]}
          </Win11Button>
          <Win11Button variant="accent" onClick={onCancel} className="min-w-0 px-3.5 text-[12.5px]">
            {cancelLabels[step]}
          </Win11Button>
        </div>
      </div>
    </div>
  );
}

/* ── 4. Empty Recycle Bin Guilt Check ──────────────────────────────── */

export function EmptyBinModal({
  items,
  onConfirm,
  onCancel,
}: {
  items: FsNode[];
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [step, setStep] = useState<0 | 1>(0);
  const [typed, setTyped] = useState(false);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/35 p-4">
      <div className="w-full max-w-[440px] animate-dialog-in overflow-hidden rounded-lg border border-black/15 bg-white text-black/90 shadow-[0_24px_56px_rgba(0,0,0,0.34)]">
        <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#F3F3F3] pl-3 pr-1 py-1">
          <span className="text-[12px] font-medium">
            {step === 0 ? "Empty Recycle Bin" : "Are you actually doing this?"}
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-7 w-9 items-center justify-center rounded-[4px] hover:bg-[#C42B1C] hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="p-5">
          <div className="flex items-start gap-3.5">
            <RecycleBinFullIcon className={cn("h-11 w-11 shrink-0", step === 1 && "animate-plead-tremble")} />
            <div className="min-w-0 flex-1 text-[13px] leading-5">
              {step === 0 ? (
                <>
                  <p className="font-semibold">
                    Permanently obliterate {items.length} file{items.length === 1 ? "" : "s"} who were patiently
                    waiting for your forgiveness?
                  </p>
                  <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto rounded-[4px] border border-black/10 bg-[#F9F9F9] p-2 text-[11.5px] text-black/70">
                    {items.slice(0, 6).map((f) => (
                      <li key={f.id} className="truncate">
                        • <strong>{f.name}</strong> — &ldquo;Please don&apos;t&rdquo;
                      </li>
                    ))}
                    {items.length > 6 && <li className="text-black/45">…and {items.length - 6} more weeping souls</li>}
                  </ul>
                </>
              ) : (
                <>
                  <p className="font-semibold text-[#A4262C]">They won&apos;t even go to the cloud. Just the void.</p>
                  <p className="mt-1.5 text-black/75">
                    The Recycle Bin itself will also remember this day and rattle silently every time you log in.
                  </p>
                  <label className="mt-3 flex items-center gap-2 text-[12px] text-black/80">
                    <input
                      type="checkbox"
                      checked={typed}
                      onChange={(e) => setTyped(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#C42B1C]"
                    />
                    I confirm I have a heart made of unformatted sectors.
                  </label>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-black/[0.06] bg-[#F3F3F3] px-5 py-3.5">
          {step === 0 ? (
            <Win11Button onClick={() => setStep(1)} className="text-[12.5px]">
              Proceed anyway
            </Win11Button>
          ) : (
            <Win11Button
              disabled={!typed}
              onClick={onConfirm}
              className="border-[#C42B1C]/40 bg-[#FDE7E9] text-[12.5px] text-[#A4262C] hover:bg-[#FBD3D7]"
            >
              Yes, I feel nothing
            </Win11Button>
          )}
          <Win11Button variant="accent" onClick={onCancel} className="text-[12.5px]">
            No, keep them safe
          </Win11Button>
        </div>
      </div>
    </div>
  );
}

/* ── 5. Exaggerated Windows File Transfer + "Cancelling..." Trap ───── */

const CANCEL_MESSAGES = [
  "Cancelling...",
  "Un-copying byte 4 of 2,048...",
  "Politely asking NTFS to stop...",
  "Still cancelling (you really should have waited)...",
  "Rolling back 0.0001% of progress...",
  "Almost done cancelling (maybe)...",
  "Cleaning up emotional residue...",
];

export function FileTransferModal({
  mode,
  fileName,
  sizeLabel,
  fromLabel,
  toLabel,
  onComplete,
  onCancelled,
}: {
  mode: "copy" | "move";
  fileName: string;
  sizeLabel: string;
  fromLabel: string;
  toLabel: string;
  onComplete: () => void;
  onCancelled: () => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelElapsed, setCancelElapsed] = useState(0);
  const [samples, setSamples] = useState<number[]>([2]);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onCancelledRef = useRef(onCancelled);
  onCancelledRef.current = onCancelled;

  // Total copy finishes around 11.2s; cancelling takes a painful 7.6s!
  useEffect(() => {
    if (paused && !cancelling) return;
    const id = window.setInterval(() => {
      if (cancelling) {
        setCancelElapsed((t) => Math.min(7.6, t + 0.2));
      } else {
        setElapsed((t) => Math.min(11.2, t + 0.2));
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [paused, cancelling]);

  // Compute classic chaotic Windows transfer curve.
  const metrics = useMemo(() => {
    if (elapsed < 1.6) {
      return { pct: 0, speedNorm: 4, speedText: "0 bytes/s", eta: "Calculating time remaining..." };
    }
    if (elapsed < 3.0) {
      const p = ((elapsed - 1.6) / 1.4) * 34;
      const jitter = Math.sin(elapsed * 19) * 18 + 76;
      return {
        pct: p,
        speedNorm: Math.max(20, Math.min(96, jitter)),
        speedText: `${Math.round(280 + jitter * 1.9)} MB/s`,
        eta: "About 1 second",
      };
    }
    if (elapsed < 4.4) {
      const p = 34 + ((elapsed - 3.0) / 1.4) * 12;
      const drop = Math.max(6, 70 - (elapsed - 3.0) * 48 + Math.sin(elapsed * 23) * 14);
      return {
        pct: p,
        speedNorm: drop,
        speedText: `${Math.max(12, Math.round(drop * 0.9))} KB/s`,
        eta: "About 14 hours, 22 minutes",
      };
    }
    if (elapsed < 8.4) {
      // Classic flatline at 0 bytes/sec!
      const p = 46 + (elapsed - 4.4) * 0.4;
      const days = 4382 + Math.floor((elapsed - 4.4) * 613);
      return {
        pct: p,
        speedNorm: 1.5,
        speedText: "0 bytes/s",
        eta: `About ${days.toLocaleString()} days, 11 hours`,
      };
    }
    if (elapsed < 9.8) {
      // Sudden miracle jump to 99%, then stalls
      const p = Math.min(99, 48 + ((elapsed - 8.4) / 0.8) * 51);
      return {
        pct: p,
        speedNorm: p < 99 ? 92 : 2,
        speedText: p < 99 ? "9.4 GB/s" : "0 bytes/s",
        eta: p < 99 ? "About 5 seconds" : "About 9,999 days (99% forever)",
      };
    }
    if (elapsed < 11.2) {
      return { pct: 99, speedNorm: 1, speedText: "1 byte/s", eta: "About 1 second (lying)" };
    }
    return { pct: 100, speedNorm: 65, speedText: "Done", eta: "Completed" };
  }, [elapsed]);

  // Append speed sample whenever elapsed increments.
  useEffect(() => {
    if (cancelling || paused) return;
    setSamples((prev) => {
      const next = [...prev, metrics.speedNorm];
      return next.length > 56 ? next.slice(next.length - 56) : next;
    });
  }, [elapsed, cancelling, paused, metrics.speedNorm]);

  const reachedEnd = !cancelling && elapsed >= 11.2;
  useEffect(() => {
    if (!reachedEnd || doneRef.current) return;
    doneRef.current = true;
    const t = window.setTimeout(() => onCompleteRef.current(), 280);
    return () => window.clearTimeout(t);
  }, [reachedEnd]);

  const reachedCancelEnd = cancelling && cancelElapsed >= 7.6;
  useEffect(() => {
    if (!reachedCancelEnd || doneRef.current) return;
    doneRef.current = true;
    onCancelledRef.current();
  }, [reachedCancelEnd]);

  const svgPoints = useMemo(() => {
    const w = 360;
    const h = 76;
    if (samples.length < 2) return `0,${h} ${w},${h}`;
    const stepX = w / 55;
    const line = samples
      .map((v, i) => `${(i * stepX).toFixed(1)},${(h - (v / 100) * (h - 6)).toFixed(1)}`)
      .join(" ");
    const lastX = ((samples.length - 1) * stepX).toFixed(1);
    return `0,${h} ${line} ${lastX},${h}`;
  }, [samples]);

  const svgStroke = useMemo(() => {
    const w = 360;
    const h = 76;
    const stepX = w / 55;
    return samples
      .map((v, i) => `${(i * stepX).toFixed(1)},${(h - (v / 100) * (h - 6)).toFixed(1)}`)
      .join(" ");
  }, [samples]);

  const verb = mode === "copy" ? "Copying" : "Moving";
  const cancelMsg = CANCEL_MESSAGES[Math.min(CANCEL_MESSAGES.length - 1, Math.floor(cancelElapsed / 1.1))];

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/20 p-4">
      <div className="w-full max-w-[420px] animate-dialog-in overflow-hidden rounded-lg border border-black/15 bg-white text-black/90 shadow-[0_24px_52px_rgba(0,0,0,0.3)]">
        <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#F3F3F3] pl-3 pr-1 py-1">
          <span className="text-[12px] font-medium">
            {cancelling ? "Cancelling..." : `${Math.round(metrics.pct)}% complete`}
          </span>
          <button
            type="button"
            disabled={cancelling}
            onClick={() => setCancelling(true)}
            className="flex h-7 w-9 items-center justify-center rounded-[4px] hover:bg-[#C42B1C] hover:text-white disabled:opacity-40"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[13.5px] font-semibold">
                {cancelling ? cancelMsg : `${verb} 1 item from ${fromLabel} to ${toLabel}`}
              </div>
              <div className="mt-0.5 text-[11.5px] text-black/55">
                {cancelling
                  ? `Please wait while we take longer to cancel than to finish (${Math.max(0, Math.ceil(7.6 - cancelElapsed))}s…)`
                  : paused
                    ? "Paused — the file is catching its breath"
                    : `${Math.round(metrics.pct)}% complete · Speed: ${metrics.speedText}`}
              </div>
            </div>
            {!cancelling && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  title={paused ? "Resume" : "Pause"}
                  className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-black/15 text-[10px] hover:bg-black/[0.05]"
                >
                  {paused ? "▶" : "❚❚"}
                </button>
                <button
                  type="button"
                  onClick={() => setCancelling(true)}
                  title="Cancel (warning: takes forever)"
                  className="flex h-6 w-6 items-center justify-center rounded-[3px] border border-black/15 hover:bg-[#FDE7E9] hover:text-[#C42B1C]"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* Classic Windows transfer speed graph */}
          <div className="relative mt-3 h-[78px] w-full overflow-hidden rounded-[2px] border border-black/20 bg-white">
            <svg viewBox="0 0 360 76" preserveAspectRatio="none" className="h-full w-full">
              {/* subtle grid */}
              {[19, 38, 57].map((y) => (
                <line key={y} x1="0" y1={y} x2="360" y2={y} stroke="rgba(0,0,0,0.06)" strokeWidth="1" />
              ))}
              {[72, 144, 216, 288].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="76" stroke="rgba(0,0,0,0.06)" strokeWidth="1" />
              ))}
              {!cancelling && (
                <>
                  <polygon
                    points={svgPoints}
                    fill={paused ? "rgba(217,119,6,0.32)" : "rgba(22,163,74,0.38)"}
                  />
                  <polyline
                    points={svgStroke}
                    fill="none"
                    stroke={paused ? "#D97706" : "#16A34A"}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </>
              )}
            </svg>
            {cancelling && (
              <div className="absolute inset-x-0 bottom-0 h-2 overflow-hidden bg-[#FFF4CE]">
                <div className="h-full w-1/3 animate-indeterminate-bar bg-[#D97706]" />
              </div>
            )}
            <span className="pointer-events-none absolute right-1.5 top-1 text-[10px] font-medium tabular-nums text-black/55">
              {cancelling ? "0 bytes/s (stuck)" : metrics.speedText}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[11.5px]">
            <span className="text-black/55">Name:</span>
            <span className="truncate font-medium">{fileName}</span>
            <span className="text-black/55">Time remaining:</span>
            <span className="tabular-nums">{cancelling ? "Yes" : metrics.eta}</span>
            <span className="text-black/55">Items remaining:</span>
            <span className="tabular-nums">1 ({sizeLabel || "2 KB"})</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-black/[0.06] bg-[#F3F3F3] px-4 py-2.5">
          <Win11Button
            disabled={cancelling}
            onClick={() => setCancelling(true)}
            className="min-w-[92px] text-[12px]"
          >
            {cancelling ? "Cancelling..." : "Cancel"}
          </Win11Button>
        </div>
      </div>
    </div>
  );
}

/* ── 6. "File in Use" Dialog ───────────────────────────────────────── */

export function FileInUseModal({
  node,
  actionWord,
  onSuccess,
  onCancel,
}: {
  node: FsNode;
  actionWord: "renamed" | "moved";
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [tries, setTries] = useState(0);

  const reasons = [
    "The action can't be completed because the file is open in File Explorer.",
    "Still open in File Explorer. (Yes, the very window you're using right now.)",
    "Okay, File Explorer blinked and dropped the lock. Try one last time.",
  ];

  const handleRetry = () => {
    if (tries >= 1) {
      onSuccess();
    } else {
      setTries((t) => t + 1);
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/25 p-4">
      <div className="w-full max-w-[410px] animate-dialog-in overflow-hidden rounded-lg border border-black/15 bg-white text-black/90 shadow-[0_24px_52px_rgba(0,0,0,0.28)]">
        <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#F3F3F3] pl-3 pr-1 py-1">
          <span className="text-[12px] font-medium">File In Use</span>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-7 w-9 items-center justify-center rounded-[4px] hover:bg-[#C42B1C] hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="p-5">
          <div className="flex items-start gap-3">
            <WarningIcon className="mt-0.5 h-7 w-7 shrink-0" />
            <div className="text-[13px] leading-5">
              <p className="font-semibold">{reasons[Math.min(tries, reasons.length - 1)]}</p>
              <p className="mt-1 text-black/65">
                Close the file and try again so it can be {actionWord}.
              </p>
              <div className="mt-3 flex items-center gap-2.5 rounded-[4px] border border-black/10 bg-[#F9F9F9] px-3 py-2">
                {renderFsNodeIcon(node, "h-7 w-7 shrink-0")}
                <div className="min-w-0">
                  <div className="truncate text-[12.5px] font-medium">{node.name}</div>
                  <div className="text-[11px] text-black/50">
                    Type: {node.typeLabel} · Size: {node.sizeLabel || "2 KB"}
                  </div>
                </div>
              </div>
              {tries === 1 && (
                <p className="mt-2 text-[11px] text-[#005FB8]">
                  Hint: Spam &ldquo;Try Again&rdquo; like a real Windows user. It works this time.
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-black/[0.06] bg-[#F3F3F3] px-4 py-3">
          <Win11Button variant="accent" onClick={handleRetry} className="min-w-[92px] text-[12.5px]">
            Try Again
          </Win11Button>
          <Win11Button onClick={onCancel} className="min-w-[82px] text-[12.5px]">
            Cancel
          </Win11Button>
        </div>
      </div>
    </div>
  );
}

/* ── 7. Properties Dialog (Nonsense Metrics) ───────────────────────── */

export function PropertiesModal({ node, onClose }: { node: FsNode; onClose: () => void }) {
  const [tab, setTab] = useState<"general" | "security" | "feelings">("general");
  const [haunted, setHaunted] = useState(true);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/25 p-4">
      <div className="w-full max-w-[380px] animate-dialog-in overflow-hidden rounded-lg border border-black/15 bg-[#F3F3F3] text-black/90 shadow-[0_24px_52px_rgba(0,0,0,0.28)]">
        <div className="flex items-center justify-between pl-3 pr-1 py-1">
          <span className="truncate text-[12px] font-medium">{node.name} Properties</span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-9 items-center justify-center rounded-[4px] hover:bg-[#C42B1C] hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex gap-0.5 px-3 pt-1 text-[12px]">
          {(["general", "security", "feelings"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "rounded-t-[4px] border border-b-0 px-3 py-1 capitalize",
                tab === t
                  ? "border-black/15 bg-white font-medium text-black/90"
                  : "border-transparent text-black/60 hover:bg-black/[0.04]",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mx-3 min-h-[250px] rounded-b-[4px] rounded-tr-[4px] border border-black/15 bg-white p-4 text-[12px]">
          {tab === "general" && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 border-b border-black/10 pb-3">
                {renderFsNodeIcon(node, "h-9 w-9 shrink-0")}
                <span className="truncate rounded-[3px] border border-black/20 bg-[#F9F9F9] px-2 py-1 text-[12.5px] font-medium">
                  {node.name}
                </span>
              </div>
              <div className="grid grid-cols-[96px_1fr] gap-y-1.5">
                <span className="text-black/55">Type of file:</span>
                <span>{node.typeLabel}</span>
                <span className="text-black/55">Opens with:</span>
                <span>{node.kind === "text" || node.kind === "log" ? "InkPad (no keyboard)" : "Reluctance"}</span>
                <span className="text-black/55">Location:</span>
                <span className="truncate">C:\Somewhere\Probably</span>
                <span className="text-black/55">Size:</span>
                <span className="tabular-nums">
                  {node.sizeLabel || "2 KB"} ({Math.max(2048, node.sizeBytes).toLocaleString()} bytes)
                </span>
                <span className="text-black/55">Size on disk:</span>
                <span className="font-semibold text-[#A4262C] tabular-nums">{node.sizeOnDiskLabel}</span>
              </div>
              <div className="grid grid-cols-[96px_1fr] gap-y-1.5 border-t border-black/10 pt-2.5">
                <span className="text-black/55">Created:</span>
                <span>{node.createdLabel}</span>
                <span className="text-black/55">Modified:</span>
                <span>{node.modifiedLabel}</span>
                <span className="text-black/55">Accessed:</span>
                <span>{node.accessedLabel}</span>
              </div>
              <div className="flex items-center gap-4 border-t border-black/10 pt-2.5">
                <span className="text-black/55">Attributes:</span>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked readOnly className="accent-[#005FB8]" />
                  Read-only-ish
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={haunted}
                    onChange={(e) => setHaunted(e.target.checked)}
                    className="accent-[#005FB8]"
                  />
                  Haunted
                </label>
              </div>
            </div>
          )}

          {tab === "security" && (
            <div className="space-y-2.5">
              <p className="text-black/65">Group or user names:</p>
              <div className="divide-y divide-black/[0.06] rounded-[4px] border border-black/15">
                {[
                  { who: "SYSTEM", perm: "Full control" },
                  { who: "Microsoft Edge", perm: "Full control (mandatory)" },
                  { who: "TrustedInstaller", perm: "Laughs at you" },
                  { who: "You (HostileOS User)", perm: "Ask nicely" },
                ].map((r) => (
                  <div key={r.who} className="flex items-center justify-between px-2.5 py-1.5">
                    <span className="font-medium">{r.who}</span>
                    <span className="text-[11px] text-black/55">{r.perm}</span>
                  </div>
                ))}
              </div>
              <p className="rounded-[4px] bg-[#FFF4CE]/65 px-2.5 py-2 text-[11px] text-[#7A5200]">
                To change permissions, please obtain written permission from TrustedInstaller in triplicate.
              </p>
            </div>
          )}

          {tab === "feelings" && (
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-black/60">Emotional attachment to you</span>
                  <span className="font-semibold tabular-nums">{node.emotionalAttachment}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full bg-[#005FB8]"
                    style={{ width: `${node.emotionalAttachment}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11.5px]">
                  <span className="text-black/60">Suspiciousness index</span>
                  <span className="font-semibold tabular-nums">{node.suspiciousness}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full bg-[#C42B1C]"
                    style={{ width: `${node.suspiciousness}%` }}
                  />
                </div>
              </div>
              <div className="rounded-[4px] border border-black/10 bg-[#F9F9F9] p-2.5">
                <div className="text-[11px] text-black/50">Current vibe</div>
                <div className="mt-0.5 text-[13px] font-medium">{node.vibe}</div>
              </div>
              <p className="text-[11px] italic text-black/55">
                &ldquo;Please don&apos;t put me in the Recycle Bin. It smells like expired cookies in there.&rdquo;
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 px-3 py-3">
          <Win11Button variant="accent" onClick={onClose} className="min-w-[76px] text-[12px]">
            OK
          </Win11Button>
          <Win11Button onClick={onClose} className="min-w-[76px] text-[12px]">
            Cancel
          </Win11Button>
        </div>
      </div>
    </div>
  );
}
