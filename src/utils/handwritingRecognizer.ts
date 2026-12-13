export interface Point {
  x: number;
  y: number;
}

export type RecognizerMode = "upper" | "lower" | "digits";

export interface RecognitionCandidate {
  char: string;
  score: number;
}

const SIZE = 28;
const INNER = 20;
const PAD = (SIZE - INNER) / 2;

interface Feature {
  char: string;
  bitmap: Float32Array;
  hog: Float32Array;
  proj: Float32Array;
  logAspect: number;
  strokeHint?: number;
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}

function l2Normalize(arr: Float32Array): Float32Array {
  let sum = 0;
  for (let i = 0; i < arr.length; i++) sum += arr[i] * arr[i];
  const norm = Math.sqrt(sum);
  if (norm > 1e-6) {
    for (let i = 0; i < arr.length; i++) arr[i] /= norm;
  }
  return arr;
}

function dot(a: Float32Array, b: Float32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function blur3x3(src: Float32Array): Float32Array {
  const dst = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    const ym = y > 0 ? y - 1 : 0;
    const yp = y < SIZE - 1 ? y + 1 : SIZE - 1;
    for (let x = 0; x < SIZE; x++) {
      const xm = x > 0 ? x - 1 : 0;
      const xp = x < SIZE - 1 ? x + 1 : SIZE - 1;
      const v =
        src[ym * SIZE + xm] +
        2 * src[ym * SIZE + x] +
        src[ym * SIZE + xp] +
        2 * src[y * SIZE + xm] +
        4 * src[y * SIZE + x] +
        2 * src[y * SIZE + xp] +
        src[yp * SIZE + xm] +
        2 * src[yp * SIZE + x] +
        src[yp * SIZE + xp];
      dst[y * SIZE + x] = v / 16;
    }
  }
  return dst;
}

function extractFeatures(gray: Float32Array, aspect: number, char: string, strokeHint?: number): Feature {
  const blurred = blur3x3(blur3x3(gray));

  // 4x4 spatial cells, 4 unsigned orientation bins (0, 45, 90, 135 deg)
  const hog = new Float32Array(4 * 4 * 4);
  const cell = SIZE / 4; // 7
  for (let y = 1; y < SIZE - 1; y++) {
    const cy = Math.min(3, Math.floor(y / cell));
    for (let x = 1; x < SIZE - 1; x++) {
      const gx = blurred[y * SIZE + (x + 1)] - blurred[y * SIZE + (x - 1)];
      const gy = blurred[(y + 1) * SIZE + x] - blurred[(y - 1) * SIZE + x];
      const mag = Math.hypot(gx, gy);
      if (mag < 1e-4) continue;
      let ang = Math.atan2(gy, gx);
      if (ang < 0) ang += Math.PI;
      const bin = Math.min(3, Math.floor((ang / Math.PI) * 4));
      const cx = Math.min(3, Math.floor(x / cell));
      hog[(cy * 4 + cx) * 4 + bin] += mag;
    }
  }

  // 7 horizontal + 7 vertical density projections
  const proj = new Float32Array(14);
  for (let y = 0; y < SIZE; y++) {
    const ry = Math.min(6, Math.floor(y / 4));
    for (let x = 0; x < SIZE; x++) {
      const v = blurred[y * SIZE + x];
      if (v > 0) {
        proj[ry] += v;
        proj[7 + Math.min(6, Math.floor(x / 4))] += v;
      }
    }
  }

  return {
    char,
    bitmap: l2Normalize(blurred),
    hog: l2Normalize(hog),
    proj: l2Normalize(proj),
    logAspect: Math.log(clamp(aspect, 0.14, 7)),
    strokeHint,
  };
}

function canvasToNormalizedGray(srcCanvas: HTMLCanvasElement): { gray: Float32Array; aspect: number } | null {
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const sctx = srcCanvas.getContext("2d");
  if (!sctx) return null;
  const data = sctx.getImageData(0, 0, sw, sh).data;

  let minX = sw;
  let minY = sh;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const a = data[(y * sw + x) * 4 + 3];
      if (a > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;

  const bw = Math.max(1, maxX - minX + 1);
  const bh = Math.max(1, maxY - minY + 1);
  const aspect = bw / bh;
  const scale = INNER / Math.max(bw, bh);
  const dw = bw * scale;
  const dh = bh * scale;
  const dx = PAD + (INNER - dw) / 2;
  const dy = PAD + (INNER - dh) / 2;

  const out = document.createElement("canvas");
  out.width = SIZE;
  out.height = SIZE;
  const octx = out.getContext("2d")!;
  octx.imageSmoothingEnabled = true;
  octx.drawImage(srcCanvas, minX, minY, bw, bh, dx, dy, dw, dh);

  const odata = octx.getImageData(0, 0, SIZE, SIZE).data;
  const gray = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    gray[i] = odata[i * 4 + 3] / 255;
  }
  return { gray, aspect };
}

function renderStrokesToFeature(strokes: Point[][], char = "?"): Feature | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of strokes) {
    for (const p of s) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
  }
  if (!Number.isFinite(minX)) return null;

  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const aspect = bw / bh;
  const scale = INNER / Math.max(bw, bh);
  const dw = bw * scale;
  const dh = bh * scale;
  const ox = PAD + (INNER - dw) / 2;
  const oy = PAD + (INNER - dh) / 2;

  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext("2d")!;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#000";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.65;

  for (const s of strokes) {
    if (s.length === 0) continue;
    if (s.length === 1) {
      const px = ox + (s[0].x - minX) * scale;
      const py = oy + (s[0].y - minY) * scale;
      ctx.beginPath();
      ctx.arc(px, py, 1.6, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(ox + (s[0].x - minX) * scale, oy + (s[0].y - minY) * scale);
    for (let i = 1; i < s.length; i++) {
      ctx.lineTo(ox + (s[i].x - minX) * scale, oy + (s[i].y - minY) * scale);
    }
    ctx.stroke();
  }

  const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const gray = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    gray[i] = data[i * 4 + 3] / 255;
  }
  return extractFeatures(gray, aspect, char, strokes.length);
}

/** Helper to turn compact [x,y] tuples into Point[][]. */
function poly(...lines: [number, number][][]): Point[][] {
  return lines.map((line) => line.map(([x, y]) => ({ x: x * 100, y: y * 100 })));
}

function arcPts(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, steps = 14): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
  }
  return pts;
}

/** Hand-crafted stroke templates capturing natural mouse-drawn block glyphs. */
const HAND_TEMPLATES: [string, Point[][]][] = [
  ["A", poly([[0, 1], [0.5, 0], [1, 1]], [[0.22, 0.62], [0.78, 0.62]])],
  ["B", poly([[0.1, 0], [0.1, 1]], [[0.1, 0], ...arcPts(0.42, 0.25, 0.36, 0.25, -Math.PI / 2, Math.PI / 2), [0.1, 0.5], ...arcPts(0.45, 0.75, 0.4, 0.25, -Math.PI / 2, Math.PI / 2), [0.1, 1]])],
  ["C", poly(arcPts(0.55, 0.5, 0.42, 0.46, 0.55, Math.PI * 2 - 0.55, 18))],
  ["D", poly([[0.1, 0], [0.1, 1]], [[0.1, 0], ...arcPts(0.35, 0.5, 0.48, 0.5, -Math.PI / 2, Math.PI / 2), [0.1, 1]])],
  ["E", poly([[0.12, 0], [0.12, 1]], [[0.12, 0], [0.85, 0]], [[0.12, 0.5], [0.74, 0.5]], [[0.12, 1], [0.85, 1]])],
  ["F", poly([[0.12, 0], [0.12, 1]], [[0.12, 0], [0.85, 0]], [[0.12, 0.5], [0.72, 0.5]])],
  ["G", poly([...arcPts(0.52, 0.5, 0.44, 0.48, Math.PI * 2 - 0.55, 0.25, 18), [0.94, 0.56], [0.55, 0.56]])],
  ["H", poly([[0.12, 0], [0.12, 1]], [[0.88, 0], [0.88, 1]], [[0.12, 0.5], [0.88, 0.5]])],
  ["I", poly([[0.5, 0], [0.5, 1]])],
  ["I", poly([[0.5, 0], [0.5, 1]], [[0.2, 0], [0.8, 0]], [[0.2, 1], [0.8, 1]])],
  ["J", poly([[0.72, 0], [0.72, 0.72], ...arcPts(0.45, 0.72, 0.27, 0.26, 0, Math.PI)])],
  ["J", poly([[0.25, 0], [0.9, 0]], [[0.65, 0], [0.65, 0.74], ...arcPts(0.4, 0.74, 0.25, 0.24, 0, Math.PI)])],
  ["K", poly([[0.12, 0], [0.12, 1]], [[0.85, 0], [0.15, 0.52], [0.88, 1]])],
  ["L", poly([[0.14, 0], [0.14, 1], [0.86, 1]])],
  ["M", poly([[0.05, 1], [0.05, 0], [0.5, 0.65], [0.95, 0], [0.95, 1]])],
  ["N", poly([[0.1, 1], [0.1, 0], [0.9, 1], [0.9, 0]])],
  ["O", poly(arcPts(0.5, 0.5, 0.42, 0.48, 0, Math.PI * 2, 20))],
  ["P", poly([[0.14, 0], [0.14, 1]], [[0.14, 0], ...arcPts(0.44, 0.26, 0.36, 0.26, -Math.PI / 2, Math.PI / 2), [0.14, 0.52]])],
  ["Q", poly(arcPts(0.48, 0.48, 0.4, 0.44, 0, Math.PI * 2, 20), [[0.58, 0.66], [0.95, 1]])],
  ["R", poly([[0.14, 0], [0.14, 1]], [[0.14, 0], ...arcPts(0.44, 0.26, 0.35, 0.26, -Math.PI / 2, Math.PI / 2), [0.14, 0.52]], [[0.46, 0.52], [0.88, 1]])],
  ["S", poly([...arcPts(0.5, 0.26, 0.34, 0.24, -0.35, -Math.PI * 1.48, 14), ...arcPts(0.5, 0.74, 0.36, 0.25, -Math.PI * 0.48, Math.PI * 0.85, 14)])],
  ["T", poly([[0.08, 0], [0.92, 0]], [[0.5, 0], [0.5, 1]])],
  ["U", poly([[0.12, 0], [0.12, 0.66], ...arcPts(0.5, 0.66, 0.38, 0.32, Math.PI, 0, 14), [0.88, 0]])],
  ["V", poly([[0.08, 0], [0.5, 1], [0.92, 0]])],
  ["W", poly([[0, 0], [0.24, 1], [0.5, 0.35], [0.76, 1], [1, 0]])],
  ["X", poly([[0.1, 0], [0.9, 1]], [[0.9, 0], [0.1, 1]])],
  ["Y", poly([[0.1, 0], [0.5, 0.5], [0.9, 0]], [[0.5, 0.5], [0.5, 1]])],
  ["Y", poly([[0.12, 0], [0.5, 0.5]], [[0.9, 0], [0.35, 1]])],
  ["Z", poly([[0.1, 0], [0.9, 0], [0.1, 1], [0.9, 1]])],
  ["Z", poly([[0.1, 0], [0.9, 0], [0.1, 1], [0.9, 1]], [[0.28, 0.5], [0.72, 0.5]])],
  // Digits
  ["0", poly(arcPts(0.5, 0.5, 0.36, 0.48, 0, Math.PI * 2, 20))],
  ["1", poly([[0.5, 0], [0.5, 1]])],
  ["1", poly([[0.28, 0.24], [0.55, 0], [0.55, 1]], [[0.26, 1], [0.82, 1]])],
  ["2", poly([...arcPts(0.5, 0.28, 0.34, 0.26, -Math.PI * 0.85, Math.PI * 0.18, 12), [0.14, 1], [0.88, 1]])],
  ["3", poly([...arcPts(0.46, 0.26, 0.34, 0.24, -Math.PI * 0.85, Math.PI * 0.48, 12), ...arcPts(0.48, 0.74, 0.36, 0.25, -Math.PI * 0.48, Math.PI * 0.85, 12)])],
  ["4", poly([[0.18, 0], [0.18, 0.58], [0.88, 0.58]], [[0.72, 0], [0.72, 1]])],
  ["4", poly([[0.72, 1], [0.72, 0], [0.12, 0.62], [0.9, 0.62]])],
  ["5", poly([[0.82, 0], [0.2, 0], [0.18, 0.46], ...arcPts(0.48, 0.7, 0.36, 0.28, -Math.PI * 0.58, Math.PI * 0.85, 14)])],
  ["6", poly([...arcPts(0.52, 0.5, 0.36, 0.48, -Math.PI * 0.28, -Math.PI, 12), ...arcPts(0.5, 0.7, 0.34, 0.28, Math.PI, -Math.PI, 14)])],
  ["7", poly([[0.12, 0], [0.88, 0], [0.36, 1]])],
  ["7", poly([[0.12, 0], [0.88, 0], [0.36, 1]], [[0.3, 0.48], [0.78, 0.48]])],
  ["8", poly([...arcPts(0.5, 0.26, 0.3, 0.24, 0, Math.PI * 2, 16)], [...arcPts(0.5, 0.74, 0.35, 0.25, 0, Math.PI * 2, 16)])],
  ["9", poly([...arcPts(0.5, 0.3, 0.34, 0.28, 0, Math.PI * 2, 16), [0.84, 0.3], [0.8, 1]])],
  ["!", poly([[0.5, 0], [0.5, 0.68]], [[0.5, 0.94]])],
  ["?", poly([...arcPts(0.5, 0.26, 0.32, 0.24, -Math.PI * 0.85, Math.PI * 0.34, 12), [0.5, 0.68]], [[0.5, 0.95]])],
  ["-", poly([[0, 0.5], [1, 0.5]])],
];

const UPPER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ!?-";
const LOWER_CHARS = "abcdefghijklmnopqrstuvwxyz!?-";
const DIGIT_CHARS = "0123456789!?-";

const FONT_VARIANTS = [
  "500 46px 'Segoe UI', 'Selawik', Arial, sans-serif",
  "700 46px 'Segoe UI', 'Selawik', Arial, sans-serif",
  "400 46px 'Trebuchet MS', 'Helvetica Neue', sans-serif",
  "600 46px 'Consolas', 'Courier New', monospace",
];
const ANGLES = [-0.14, 0, 0.14];

const cache: Partial<Record<RecognizerMode, Feature[]>> = {};

function buildTemplates(mode: RecognizerMode): Feature[] {
  if (cache[mode]) return cache[mode]!;
  const list: Feature[] = [];
  const scratch = document.createElement("canvas");
  scratch.width = 72;
  scratch.height = 72;
  const ctx = scratch.getContext("2d")!;

  const charset = mode === "upper" ? UPPER_CHARS : mode === "lower" ? LOWER_CHARS : DIGIT_CHARS;
  const allowed = new Set(charset.split(""));

  const addFontChar = (renderChar: string, label: string) => {
    for (const font of FONT_VARIANTS) {
      for (const ang of ANGLES) {
        ctx.clearRect(0, 0, 72, 72);
        ctx.save();
        ctx.translate(36, 38);
        ctx.rotate(ang);
        ctx.font = font;
        ctx.fillStyle = "#000";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(renderChar, 0, 0);
        ctx.restore();
        const norm = canvasToNormalizedGray(scratch);
        if (norm) list.push(extractFeatures(norm.gray, norm.aspect, label));
      }
    }
  };

  for (const ch of charset) {
    addFontChar(ch, ch);
  }
  // In lowercase mode, also let users draw uppercase block letters and emit lowercase.
  if (mode === "lower") {
    for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
      addFontChar(ch, ch.toLowerCase());
    }
  }

  // Add hand-crafted stroke templates (with slight tilt variants) for crisp mouse recognition.
  for (const [rawChar, strokes] of HAND_TEMPLATES) {
    const label = mode === "lower" && /[A-Z]/.test(rawChar) ? rawChar.toLowerCase() : rawChar;
    if (!allowed.has(label)) continue;
    for (const ang of [-0.12, 0, 0.12]) {
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const rotated = strokes.map((s) =>
        s.map((p) => {
          const x = p.x - 50;
          const y = p.y - 50;
          return { x: x * cos - y * sin + 50, y: x * sin + y * cos + 50 };
        }),
      );
      const feat = renderStrokesToFeature(rotated, label);
      if (feat) list.push(feat);
    }
  }

  cache[mode] = list;
  return list;
}

export function recognizeCharacter(strokes: Point[][], mode: RecognizerMode): RecognitionCandidate[] {
  const nonEmpty = strokes.filter((s) => s.length > 0);
  if (nonEmpty.length === 0) return [];

  // Measure bounding box & total path length for tiny-dot / dash shortcuts.
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let totalLen = 0;
  for (const s of nonEmpty) {
    for (let i = 0; i < s.length; i++) {
      const p = s[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (i > 0) totalLen += Math.hypot(p.x - s[i - 1].x, p.y - s[i - 1].y);
    }
  }
  const bw = maxX - minX;
  const bh = maxY - minY;

  if (bw < 13 && bh < 13 && totalLen < 22) {
    return [
      { char: ".", score: 0.96 },
      { char: ",", score: 0.5 },
      { char: mode === "digits" ? "0" : mode === "lower" ? "o" : "O", score: 0.3 },
    ];
  }

  if (nonEmpty.length === 1 && bw > 24 && bh < Math.max(12, bw * 0.24)) {
    return [
      { char: "-", score: 0.94 },
      { char: "_", score: 0.55 },
      { char: ".", score: 0.2 },
    ];
  }

  const input = renderStrokesToFeature(nonEmpty);
  if (!input) return [];

  const templates = buildTemplates(mode);
  const bestByChar = new Map<string, number>();

  for (const tpl of templates) {
    const bmpSim = dot(input.bitmap, tpl.bitmap);
    const hogSim = dot(input.hog, tpl.hog);
    const projSim = dot(input.proj, tpl.proj);
    const aspectPenalty = Math.abs(input.logAspect - tpl.logAspect) * 0.11;
    const score = 0.48 * bmpSim + 0.36 * hogSim + 0.16 * projSim - aspectPenalty;

    const prev = bestByChar.get(tpl.char);
    if (prev === undefined || score > prev) {
      bestByChar.set(tpl.char, score);
    }
  }

  return Array.from(bestByChar.entries())
    .map(([char, score]) => ({ char, score: clamp(score, 0, 1) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
