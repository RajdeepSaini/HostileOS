import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "../../utils/cn";

/* ------------------------------------------------------------------ */
/* Light "card" surface — used by the account-recovery panels         */
/* ------------------------------------------------------------------ */

export function LightCard({
  title,
  subtitle,
  children,
  className,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[440px] rounded-lg border border-black/10 bg-white text-black/90 shadow-[0_16px_48px_rgba(0,0,0,0.28),0_2px_8px_rgba(0,0,0,0.16)]",
        className,
      )}
    >
      {(title || subtitle) && (
        <header className="px-8 pb-1 pt-8">
          {title && <h2 className="font-display text-[20px] font-semibold leading-7">{title}</h2>}
          {subtitle && <p className="mt-1.5 text-[14px] leading-5 text-black/60">{subtitle}</p>}
        </header>
      )}
      <div className="px-8 py-6">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Text field                                                          */
/* ------------------------------------------------------------------ */

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  label?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  hint?: ReactNode;
  /** Right-hand adornment (e.g. the arrow button) */
  adornment?: ReactNode;
  inputMode?: "text" | "numeric" | "tel";
}

export function TextField({
  label,
  value,
  onChange,
  error,
  hint,
  adornment,
  inputMode,
  className,
  ...rest
}: FieldProps) {
  return (
    <label className={cn("block", className)}>
      {label && <span className="mb-1.5 block text-[14px] font-semibold leading-5">{label}</span>}
      <span className="relative block">
        <input
          {...rest}
          value={value}
          inputMode={inputMode}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          className={cn(
            "h-8 w-full rounded-[4px] border border-black/25 bg-white pl-2.5 pr-2.5 text-[14px] leading-5 text-black/90 outline-none transition-colors",
            "hover:border-black/50 focus:border-black focus:border-b-2 focus:border-b-[#005FB8]",
            error && "border-b-[#B42318] focus:border-b-[#B42318]",
            adornment && "pr-9",
          )}
        />
        {adornment && <span className="absolute right-1 top-1/2 -translate-y-1/2">{adornment}</span>}
      </span>
      {error ? (
        <span className="mt-1.5 block text-[12px] leading-4 text-[#B42318]">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[12px] leading-4 text-black/55">{hint}</span>
      ) : null}
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Menus                                                               */
/* ------------------------------------------------------------------ */

export function MenuRow({
  children,
  onClick,
  chevron,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-8 w-full items-center justify-between rounded-[4px] px-3 text-left text-[13px] leading-5",
        "hover:bg-black/[0.06] active:bg-black/[0.04] disabled:opacity-45",
        chevron && "pr-2",
      )}
    >
      <span>{children}</span>
      {chevron && (
        <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3.5 w-3.5 text-black/55">
          <path d="m6 3.5 4.5 4.5L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}
