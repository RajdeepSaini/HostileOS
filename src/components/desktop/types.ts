export type AppId = "notepad" | "phone" | "calculator";

export interface WindowPayload {
  fileName?: string;
  initialText?: string;
}

export interface WindowInstance {
  id: string;
  appId: AppId;
  title: string;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  initialX: number;
  initialY: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
  resizable: boolean;
  payload?: WindowPayload;
}

export const TASKBAR_HEIGHT = 48;

/**
 * Compute physical mass (normalized ~0.9 – 4.2) proportional to window area.
 * Reference: 340×520 (Calculator) ≈ 1.0, 720×520 (Phone Link) ≈ 2.1, 760×560 (Notepad) ≈ 2.4.
 */
export function computeWindowMass(width: number, height: number): number {
  const area = Math.max(1, width * height);
  const baseArea = 175_000;
  return Math.max(0.85, Math.min(4.5, area / baseArea));
}
