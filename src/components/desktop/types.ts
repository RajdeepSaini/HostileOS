export type AppId = "notepad" | "phone" | "calculator" | "explorer" | "edge";

export interface WindowPayload {
  fileName?: string;
  initialText?: string;
  initialPath?: string;
  initialUrl?: string;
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

export interface WindowMassBreakdown {
  total: number;
  areaMass: number;
  domMass: number;
  domCount: number;
  iframeCount: number;
}

/**
 * Compute physical mass (in stylized "kg", ~0.8 – 8.0) from BOTH:
 *  1. Live window area (width × height)
 *  2. Number of rendered DOM/UI elements inside the window body
 *     (plus extra ballast for embedded live <iframe> webpages).
 *
 * Reference examples:
 *  - Compact Calculator (320×460, ~45 nodes) ≈ 1.1 kg  (easy to lift)
 *  - Empty Explorer folder (640×420, ~55 nodes) ≈ 1.8 kg
 *  - Notepad / InkPad (740×550, ~110 nodes) ≈ 3.0 kg
 *  - Crowded Explorer System32 (900×580, ~260 nodes) ≈ 4.9 kg (strains grip fast)
 *  - Heavy Edge page / iframe (980×640, ~240 nodes + iframe) ≈ 6.3 kg (sinks rapidly)
 */
export function computeWindowMassBreakdown(
  width: number,
  height: number,
  domCount = 0,
  iframeCount = 0,
): WindowMassBreakdown {
  const area = Math.max(1, width * height);
  const baseArea = 195_000;
  const areaMass = Math.max(0.55, Math.min(5.2, area / baseArea));

  // Scale DOM element weight smoothly so sparse vs crowded views feel distinctly different.
  const clampedDom = Math.max(0, domCount);
  const rawDomMass = clampedDom <= 20 ? clampedDom * 0.008 : 0.16 + (clampedDom - 20) / 115;
  const iframeBallast = Math.min(2.2, Math.max(0, iframeCount) * 1.45);
  const domMass = Math.min(3.6, rawDomMass + iframeBallast);

  const total = Math.max(0.8, Math.min(8.2, areaMass + domMass));
  return { total, areaMass, domMass, domCount: clampedDom, iframeCount };
}

export function computeWindowMass(width: number, height: number, domCount = 0, iframeCount = 0): number {
  return computeWindowMassBreakdown(width, height, domCount, iframeCount).total;
}

export interface GripParams {
  /** Seconds the cursor can hold the window up before grip stamina hits 0 and sinking begins. */
  maxHoldSec: number;
  /** Steady-state downward slip speed (px/sec) once grip is exhausted. */
  driftSpeed: number;
  /** Seconds for grip stamina to fully recover while resting. */
  recoverySec: number;
}

/**
 * Derive cursor grip endurance and downward slip speed from window mass.
 * Heavier windows exhaust grip dramatically faster and sink much faster.
 */
export function computeGripParams(mass: number): GripParams {
  const m = Math.max(0.8, mass);
  const maxHoldSec = Math.max(0.42, Math.min(5.6, 5.1 / Math.pow(m, 1.18)));
  const driftSpeed = Math.max(24, Math.min(340, 24 * Math.pow(m, 1.32)));
  const recoverySec = Math.max(0.9, Math.min(2.0, 0.75 + m * 0.14));
  return { maxHoldSec, driftSpeed, recoverySec };
}
