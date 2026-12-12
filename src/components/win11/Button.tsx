import type { ComponentPropsWithRef } from "react";
import { cn } from "../../utils/cn";

type Props = ComponentPropsWithRef<"button"> & {
  variant?: "standard" | "accent";
};

/** Windows 11 (WinUI 3, light theme) push button. */
export function Win11Button({ variant = "standard", className, type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-8 min-w-[96px] select-none items-center justify-center rounded-[4px] border px-3 text-[14px] leading-5 transition-colors duration-[83ms] outline-none",
        "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-black/90",
        "disabled:pointer-events-none disabled:opacity-60",
        variant === "accent"
          ? "border-[#0E6AC2] border-b-[#003E7A] bg-[#005FB8] text-white hover:bg-[#1A6DBE] active:border-[#005FB8] active:bg-[#3279C2] active:text-white/80"
          : "border-black/[0.07] border-b-black/[0.18] bg-white text-black/90 hover:bg-[#F9F9F9] active:border-b-black/[0.07] active:bg-[#F9F9F9] active:text-black/60",
        className,
      )}
      {...props}
    />
  );
}
