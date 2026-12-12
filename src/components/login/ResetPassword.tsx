import { useState } from "react";
import { Win11Button } from "../win11/Button";
import { TextField } from "../win11/Field";
import { SettingsCard, Win11Window } from "../win11/Window";
import { LockIcon } from "../icons";

interface Props {
  onExit: () => void;
  /** The new password matched — move on to the verification gauntlet. */
  onReset: (password: string) => void;
  /** Shown when a verification check wiped a previous attempt. */
  notice?: string | null;
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <path d="M4 4l16 16" />
        <path d="M9.9 5.6A9.6 9.6 0 0 1 12 5.4c5 0 8.4 4 9.4 6.1a1 1 0 0 1 0 .9 15 15 0 0 1-2.5 3.3M6.4 7.6A14.4 14.4 0 0 0 2.6 11.5a1 1 0 0 0 0 .9c1 2.1 4.4 6.1 9.4 6.1 1.6 0 3-.4 4.2-1" />
        <path d="M9.7 10.2a3 3 0 0 0 4.2 4.2" />
      </g>
    </svg>
  );
}

/**
 * "Reset password". Strictly blind: no reveal toggle, no peek button, no
 * clipboard preview — you will never see what you typed.
 */
export function ResetPassword({ onExit, onReset, notice }: Props) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const submit = () => {
    if (!password) {
      setError("Password cannot be empty.");
      setConfirmError(null);
      return;
    }
    if (!confirm) {
      setConfirmError("Confirm your new password.");
      setError(null);
      return;
    }
    if (password !== confirm) {
      setConfirmError("The passwords don't match. Type them the same. Twice. Blind.");
      setError(null);
      return;
    }
    setError(null);
    setConfirmError(null);
    onReset(password);
  };

  return (
    <Win11Window
      title="Change your password — HostileOS"
      icon={<LockIcon className="h-4 w-4 text-black/70" />}
      onClose={onExit}
      width={560}
      footer={
        <>
          <Win11Button onClick={onExit}>Cancel</Win11Button>
          <Win11Button variant="accent" onClick={submit}>
            Next
          </Win11Button>
        </>
      }
    >
      <div className="px-6 py-6 sm:px-8">
        <h2 className="font-display text-[20px] font-semibold leading-7">Create a new password</h2>
        <p className="mt-1.5 text-[14px] leading-5 text-black/60">
          Choose something memorable. You will be asked for it three more times, immediately, before anything else
          happens.
        </p>

        {notice && (
          <div className="mt-5 flex animate-rise-in items-start gap-3 rounded-[4px] border border-[#C42B1C]/25 bg-[#FDE7E9] px-4 py-3">
            <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#C42B1C]">
              <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path d="M10 5.8v5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="10" cy="13.8" r="0.85" fill="currentColor" />
            </svg>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-5">Your previous attempt was discarded</p>
              <p className="mt-0.5 text-[13px] leading-5 text-black/65">{notice}</p>
            </div>
          </div>
        )}

        <div className="mt-5 space-y-4">
          <TextField
            label="New password"
            type="password"
            value={password}
            onChange={(v) => {
              setPassword(v);
              if (error) setError(null);
            }}
            error={error}
            placeholder="Password"
            autoComplete="new-password"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
          />
          <TextField
            label="Confirm password"
            type="password"
            value={confirm}
            onChange={(v) => {
              setConfirm(v);
              if (confirmError) setConfirmError(null);
            }}
            error={confirmError}
            placeholder="Confirm password"
            autoComplete="new-password"
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
          />
        </div>

        <div className="mt-5">
          <SettingsCard
            icon={<EyeOffIcon />}
            title="Show password"
            description="Unavailable. There was never going to be a show password button."
          >
            <span
              aria-hidden="true"
              className="relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border border-black/35 bg-black/[0.06]"
            >
              <span className="ml-1 h-3 w-3 rounded-full bg-black/40" />
            </span>
          </SettingsCard>
        </div>
      </div>
    </Win11Window>
  );
}
