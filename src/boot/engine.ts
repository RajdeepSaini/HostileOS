import { TAU, clamp, ease, lerp, orbit, rand, shuffle, type Easing } from "./math";

/* ------------------------------------------------------------------ */
/* Layout                                                             */
/* ------------------------------------------------------------------ */

export interface BootLayout {
  W: number;
  H: number;
  /** spinner centre */
  cx: number;
  cy: number;
  /** spinner radius */
  R: number;
  /** dot radius */
  r: number;
  /** resting y for dots that fell to the bottom of the screen */
  floorY: number;
  logoCY: number;
  logoSize: number;
  barW: number;
  barY: number;
}

export function computeLayout(W: number, H: number): BootLayout {
  const R = clamp(H * 0.0245, 17, 30);
  const r = Math.max(2.3, R * 0.12);
  const cy = Math.round(H * 0.655);
  return {
    W,
    H,
    cx: W / 2,
    cy,
    R,
    r,
    floorY: H - r - 1.5,
    logoCY: Math.round(H * 0.4),
    logoSize: Math.round(clamp(H * 0.135, 80, 156)),
    barW: Math.round(clamp(W * 0.2, 190, 340)),
    barY: Math.round(cy + R + clamp(H * 0.036, 22, 40)),
  };
}

/* ------------------------------------------------------------------ */
/* Tuning                                                             */
/* ------------------------------------------------------------------ */

const DOT_COUNT = 5;
const GROUP_BETA = 0.58; // rhythm strength of the classic spinner (~1:3.8 top/bottom speed)
const GROUP_LAG = 0.115; // revolutions between consecutive dots
const BASE_SPEED = 0.5; // rev/s — about 2 s per lap, like the real thing
const MAX_SPEED = 3; // rev/s — when it loses its mind

const T_BLACK = 0.55;
const T_LOGO = 0.9;
const T_SPIN = 3.2;
const T_ACCEL = 2.5;
const T_SILENCE = 1.4;
const T_RISE = 1.85;
const T_BAR_IN = 0.75;
const T_STRAIN = 0.6;
const T_COMPLETE = 0.06;
const T_DETACH_FAILSAFE = 7;

const SOLO_BETA = 0.82; // the lone dot struggles much harder over the top (~1:10)
const SOLO_BASE = 0.24; // rev/s when it starts its solo effort
const SOLO_GROWTH = 0.55; // momentum gained per lap
const THETA_99 = 2 * TAU + (300 / 360) * TAU; // 10 o'clock on lap three
const THETA_100 = 3 * TAU; // back home at 12 o'clock
const RAD_PER_PCT_FWD = THETA_100 - THETA_99;
const RAD_PER_PCT_BACK = (48 / 360) * TAU;

interface TeaseStep {
  dur: number;
  /** offset from 99 in percentage points (bar & dot stay locked together) */
  to: number;
  ease: Easing;
  status?: string;
  strain?: "bell" | "fade";
}

/** The 99% tease, choreographed at length. */
const TEASE: TeaseStep[] = [
  { dur: 1.2, to: 0, ease: ease.linear, status: "Almost there" }, // freeze at 99%
  { dur: 1.5, to: 0.62, ease: ease.inOutSine, strain: "bell" }, // creep forward…
  { dur: 0.17, to: 0, ease: ease.inQuad }, // …snap back
  { dur: 0.7, to: 0, ease: ease.linear },
  { dur: 1.6, to: 0.85, ease: ease.inOutSine, strain: "bell" }, // creep even closer…
  { dur: 0.17, to: 0, ease: ease.inQuad }, // …snap back again
  { dur: 1.4, to: 0, ease: ease.linear, status: "Any second now" }, // awkward pause
  { dur: 1.0, to: 0.5, ease: ease.inOutSine, strain: "bell" },
  { dur: 0.15, to: 0, ease: ease.inQuad },
  { dur: 0.5, to: -1, ease: ease.inOutQuad, status: "Hmm. Let's try that again" }, // slide back to 98%
  { dur: 0.8, to: -1, ease: ease.linear },
  { dur: 1.2, to: -0.2, ease: ease.inOutSine, strain: "bell" }, // climb back up…
  { dur: 0.2, to: -1, ease: ease.inQuad }, // …and drop again
  { dur: 1.0, to: -1, ease: ease.linear, status: "Reconsidering" },
  { dur: 1.5, to: 0.7, ease: ease.inOutSine, strain: "bell" },
  { dur: 0.17, to: 0, ease: ease.inQuad },
  { dur: 1.3, to: 0, ease: ease.linear, status: "Nearly" },
  { dur: 0.55, to: -2, ease: ease.inOutQuad, status: "Taking a small step back" }, // 97%
  { dur: 0.7, to: -2, ease: ease.linear },
  { dur: 1.8, to: 0, ease: ease.inOutSine, strain: "bell" }, // the long climb back to 99
  { dur: 1.1, to: 0, ease: ease.linear, status: "Almost there" },
  { dur: 1.6, to: 0.95, ease: ease.inOutSine, strain: "bell" },
  { dur: 0.17, to: 0, ease: ease.inQuad },
  { dur: 1.5, to: 0, ease: ease.linear, status: "Still almost there" },
  { dur: 1.3, to: 1, ease: (t) => t ** 2.1, status: "Here we go", strain: "fade" }, // final push → 100%
];

/* ------------------------------------------------------------------ */
/* Engine                                                             */
/* ------------------------------------------------------------------ */

export type BootPhase =
  | "black"
  | "logo"
  | "spin"
  | "accelerate"
  | "detach"
  | "silence"
  | "rise"
  | "barIn"
  | "strain"
  | "load"
  | "tease"
  | "complete";

type DotMode = "ring" | "hang" | "fall" | "rest" | "rise" | "solo";

export interface Dot {
  index: number;
  /** phase lag behind the leading dot, in revolutions */
  offset: number;
  mode: DotMode;
  x: number;
  y: number;
  alpha: number;
  /** horizontal position relative to the spinner centre, in radii (survives resizes) */
  nx: number;
  vy: number;
  restitution: number;
  hang: number;
  prevTheta: number;
  planned: boolean;
  detachAt: number;
  targetAngle: number;
  survivor: boolean;
}

const BAR_PHASES = new Set<BootPhase>(["barIn", "strain", "load", "tease", "complete"]);
const RING_PHASES = new Set<BootPhase>(["spin", "accelerate", "detach"]);

export class BootEngine {
  L: BootLayout;
  phase: BootPhase = "black";
  /** 0 – 100, fractional */
  progress = 0;
  dots: Dot[];
  onComplete: (() => void) | null = null;

  private t = 0;
  private phaseT = 0;
  private phi = 0;
  private speed = 0;
  private survivor: Dot | null = null;
  private lastDetachT = -Infinity;
  private soloU = 0;
  private soloTheta = 0;
  private teaseIndex = 0;
  private teaseT = 0;
  private teaseFrom = 0;
  private completed = false;

  constructor(layout: BootLayout) {
    this.L = layout;
    this.dots = Array.from(
      { length: DOT_COUNT },
      (_, index): Dot => ({
        index,
        offset: index * GROUP_LAG,
        mode: "ring",
        x: layout.cx,
        y: layout.cy - layout.R,
        alpha: 0,
        nx: 0,
        vy: 0,
        restitution: rand(0.44, 0.56),
        hang: 0,
        prevTheta: 0,
        planned: false,
        detachAt: Infinity,
        targetAngle: 0,
        survivor: false,
      }),
    );
  }

  setLayout(layout: BootLayout) {
    this.L = layout;
  }

  get logoVisible() {
    return this.phase !== "black";
  }

  get barVisible() {
    return BAR_PHASES.has(this.phase);
  }

  get label() {
    return clamp(Math.floor(this.progress + 1e-6), 0, 100);
  }

  get status(): string | null {
    switch (this.phase) {
      case "barIn":
      case "strain":
        return "Getting things ready";
      case "load":
        if (this.progress < 38) return "Getting things ready";
        if (this.progress < 76) return "This might take several minutes";
        return "Almost there";
      case "tease":
        for (let i = Math.min(this.teaseIndex, TEASE.length - 1); i >= 0; i--) {
          const s = TEASE[i].status;
          if (s) return s;
        }
        return "Almost there";
      case "complete":
        return "Here we go";
      default:
        return null;
    }
  }

  update(dt: number) {
    this.t += dt;
    this.phaseT += dt;
    const L = this.L;

    switch (this.phase) {
      case "black":
        if (this.phaseT >= T_BLACK) this.go("logo");
        break;

      case "logo":
        if (this.phaseT >= T_LOGO) this.go("spin");
        break;

      case "spin":
        this.speed = BASE_SPEED;
        if (this.phaseT >= T_SPIN) this.go("accelerate");
        break;

      case "accelerate": {
        // exponential: faster… and faster… and faster
        const k = clamp(this.phaseT / T_ACCEL, 0, 1);
        this.speed = BASE_SPEED * (MAX_SPEED / BASE_SPEED) ** k;
        if (k >= 1) {
          this.planDetach();
          this.go("detach");
        }
        break;
      }

      case "detach":
        this.speed = MAX_SPEED;
        if (this.phaseT > T_DETACH_FAILSAFE) this.forceDetachAll();
        if (this.dots.every((d) => d.mode === "rest")) this.go("silence");
        break;

      case "silence":
        if (this.phaseT >= T_SILENCE && this.survivor) {
          this.survivor.mode = "rise";
          this.go("rise");
        }
        break;

      case "rise": {
        const s = this.survivor;
        if (!s) break;
        const k = clamp(this.phaseT / T_RISE, 0, 1);
        s.x = L.cx + s.nx * L.R;
        s.y = lerp(L.floorY, L.cy - L.R, ease.inOutSine(k));
        if (k >= 1) {
          s.mode = "solo";
          this.soloTheta = 0;
          this.go("barIn");
        }
        break;
      }

      case "barIn":
        if (this.phaseT >= T_BAR_IN) this.go("strain");
        break;

      case "strain":
        if (this.phaseT >= T_STRAIN) this.go("load");
        break;

      case "load": {
        // Progress is locked to the distance the lone dot actually travels:
        // crawling over the top → the bar creeps; plunging through the bottom → it surges.
        const ramp = ease.smoothstep(clamp(this.phaseT / 0.9, 0, 1));
        this.soloU += SOLO_BASE * Math.exp(SOLO_GROWTH * this.soloU) * ramp * dt;
        const theta = orbit(this.soloU, SOLO_BETA);
        if (theta >= THETA_99) {
          this.soloTheta = THETA_99;
          this.progress = 99;
          this.teaseIndex = 0;
          this.teaseT = 0;
          this.teaseFrom = 0;
          this.go("tease");
        } else {
          this.soloTheta = theta;
          this.progress = (99 * theta) / THETA_99;
        }
        break;
      }

      case "tease":
        this.updateTease(dt);
        break;

      case "complete":
        if (!this.completed && this.phaseT >= T_COMPLETE) {
          this.completed = true;
          this.onComplete?.();
        }
        break;
    }

    if (RING_PHASES.has(this.phase)) this.phi += this.speed * dt;
    for (const d of this.dots) this.updateDot(d, dt);
  }

  /* ---------------------------------------------------------------- */

  private go(phase: BootPhase) {
    this.phase = phase;
    this.phaseT = 0;
  }

  private updateTease(dt: number) {
    this.teaseT += dt;
    while (this.teaseIndex < TEASE.length && this.teaseT >= TEASE[this.teaseIndex].dur) {
      this.teaseT -= TEASE[this.teaseIndex].dur;
      this.teaseFrom = TEASE[this.teaseIndex].to;
      this.teaseIndex++;
    }

    if (this.teaseIndex >= TEASE.length) {
      this.progress = 100;
      this.soloTheta = THETA_100;
      this.go("complete");
      return;
    }

    const step = TEASE[this.teaseIndex];
    const k = clamp(this.teaseT / step.dur, 0, 1);
    const tau = lerp(this.teaseFrom, step.to, step.ease(k));
    this.progress = 99 + tau;
    this.soloTheta = THETA_99 + (tau >= 0 ? tau * RAD_PER_PCT_FWD : tau * RAD_PER_PCT_BACK);
  }

  private strainAmount() {
    if (this.phase === "strain") return Math.sin(Math.PI * clamp(this.phaseT / T_STRAIN, 0, 1));
    if (this.phase !== "tease") return 0;
    const step = TEASE[this.teaseIndex];
    if (!step?.strain) return 0;
    const k = clamp(this.teaseT / step.dur, 0, 1);
    return step.strain === "bell" ? 0.7 * Math.sin(Math.PI * k) : 0.8 * (1 - k);
  }

  /**
   * Randomise who lets go, in what order, and roughly when. Each dot drops from a
   * point whose x lands on its own "slot" so the fallen dots never pile on top of
   * each other. The last one standing hangs on until it reaches 12 o'clock.
   */
  private planDetach() {
    const order = shuffle(this.dots);
    const slots = shuffle([-0.95, -0.5, 0.5, 0.95]);
    let at = this.t + rand(0.08, 0.28);

    order.forEach((d, k) => {
      d.planned = true;
      if (k === order.length - 1) {
        d.survivor = true;
        d.targetAngle = 0;
        d.detachAt = at;
        this.survivor = d;
        return;
      }
      const x = clamp(slots[k] + rand(-0.04, 0.04), -0.99, 0.99);
      const a = Math.asin(x);
      const options = [a, Math.PI - a].map((v) => ((v % TAU) + TAU) % TAU);
      d.targetAngle = options[Math.random() < 0.5 ? 0 : 1];
      d.detachAt = at;
      at += rand(0.22, 0.5);
    });
  }

  private canDetach(d: Dot) {
    const sinceLast = this.t - this.lastDetachT;
    if (d.survivor) {
      // let it spin all alone for a moment before it, too, gives up
      return sinceLast >= 0.45 && this.dots.every((o) => o === d || o.mode !== "ring");
    }
    return sinceLast >= 0.17;
  }

  /**
   * Let go of a dot. It keeps the tangential velocity it had on the circle:
   * dots on the way down are flung at the floor, dots on the way up get thrown
   * into the air first and fall back — then everything bounces and settles.
   */
  private detach(d: Dot, angle: number) {
    const L = this.L;
    d.mode = "hang";
    d.nx = Math.sin(angle);
    d.x = L.cx + d.nx * L.R;
    d.y = L.cy - L.R * Math.cos(angle);
    // dθ/dt for the warped orbit, then the vertical component of R·dθ/dt
    const dTheta = TAU * this.speed * (1 - GROUP_BETA * Math.cos(angle));
    d.vy = clamp(L.R * Math.sin(angle) * dTheta * 0.62, -L.H * 1.1, L.H * 1.6);
    d.alpha = 1;
    d.hang = d.survivor ? 0.34 : rand(0.02, 0.07);
    this.lastDetachT = this.t;
  }

  private forceDetachAll() {
    for (const d of this.dots) {
      if (d.mode === "ring") this.detach(d, d.survivor ? 0 : d.prevTheta);
    }
  }

  private updateDot(d: Dot, dt: number) {
    const L = this.L;

    switch (d.mode) {
      case "ring": {
        const u = this.phi - d.offset;
        if (u <= 0) {
          d.alpha = 0;
          d.prevTheta = 0;
          return;
        }
        const theta = orbit(u, GROUP_BETA);
        if (this.phase === "detach" && d.planned && this.t >= d.detachAt && this.canDetach(d)) {
          const target = d.targetAngle;
          // did we sweep past the target angle (on any lap) since last frame?
          if (Math.floor((theta - target) / TAU) > Math.floor((d.prevTheta - target) / TAU)) {
            this.detach(d, target);
            return;
          }
        }
        d.prevTheta = theta;
        d.alpha = clamp(u / 0.045, 0, 1);
        d.x = L.cx + L.R * Math.sin(theta);
        d.y = L.cy - L.R * Math.cos(theta);
        return;
      }

      case "hang":
        d.hang -= dt;
        if (d.hang <= 0) d.mode = "fall";
        d.x = L.cx + d.nx * L.R;
        return;

      case "fall": {
        d.vy += L.H * 2.8 * dt; // gravity, scaled to the screen
        d.y += d.vy * dt;
        if (d.y >= L.floorY) {
          d.y = L.floorY;
          if (d.vy > L.H * 0.045) {
            // a real bounce, losing a little energy each time
            d.vy = -d.vy * d.restitution;
            d.restitution *= 0.86;
          } else {
            d.vy = 0;
            d.mode = "rest";
          }
        }
        d.x = L.cx + d.nx * L.R;
        return;
      }

      case "rest":
        d.x = L.cx + d.nx * L.R;
        d.y = L.floorY;
        return;

      case "rise":
        return; // driven by the phase

      case "solo": {
        const strain = this.strainAmount();
        const amp = strain * Math.max(0.7, L.r * 0.24);
        const th = this.soloTheta;
        d.alpha = 1;
        d.x = L.cx + L.R * Math.sin(th) + Math.sin(this.t * TAU * 19) * amp;
        d.y = L.cy - L.R * Math.cos(th) + Math.cos(this.t * TAU * 23) * amp * 0.6;
        return;
      }
    }
  }
}
