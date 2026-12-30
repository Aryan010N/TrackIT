import { clamp } from "./common";
import { LANDMARKS } from "./path";

/**
 * The single source of truth for the film: every scene property is a pure
 * function of scroll progress p in [0, 1]. Scrolling backwards therefore
 * reverses the whole film with no event triggers involved.
 */

export type Keys = [number, number][];

/** Monotone cubic Hermite (PCHIP) - smooth, no overshoot, flat on holds. */
export function channel(keys: Keys): (p: number) => number {
  const n = keys.length;
  const x = keys.map((k) => k[0]);
  const y = keys.map((k) => k[1]);
  const h: number[] = [];
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    h[i] = x[i + 1] - x[i];
    d[i] = (y[i + 1] - y[i]) / h[i];
  }
  const m: number[] = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * h[i] + h[i - 1];
      const w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  m[0] = 0;
  m[n - 1] = 0;
  return (p: number) => {
    if (p <= x[0]) return y[0];
    if (p >= x[n - 1]) return y[n - 1];
    let i = 0;
    while (i < n - 2 && p > x[i + 1]) i++;
    const t = (p - x[i]) / h[i];
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * y[i] +
      (t3 - 2 * t2 + t) * h[i] * m[i] +
      (-2 * t3 + 3 * t2) * y[i + 1] +
      (t3 - t2) * h[i] * m[i + 1]
    );
  };
}

// --- bus travel (metres along the road) ---------------------------------
const busS = channel([
  [0, LANDMARKS.start],
  [0.125, 170],
  [0.25, 360],
  [0.295, LANDMARKS.busStop],
  [0.36, LANDMARKS.busStop],
  [0.375, LANDMARKS.busStop + 4],
  [0.5, 535],
  [0.625, 630],
  [0.75, 700],
  [0.875, 775],
  [0.965, LANDMARKS.schoolStop - 7],
  [1, LANDMARKS.schoolStop],
]);

// --- camera: orbit around the bus (theta 0 = front, +PI/2 = door side) --
interface CamKey {
  p: number;
  th: number;
  R: number;
  H: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
  sx: number;
  sy: number;
}
const K = (p: number, th: number, R: number, H: number, tx: number, ty: number, tz: number, fov: number, sx = 0, sy = 0): CamKey => ({ p, th, R, H, tx, ty, tz, fov, sx, sy });
const camKeys: CamKey[] = [
  K(0.0, 3.39, 50, 80, 0, 0, 20, 36, 0.24, 0),
  K(0.05, 2.7, 32, 28, 0, 0.6, 10, 36, 0.24, 0),
  K(0.09, 1.7, 18, 5.5, 0, 1.2, 2, 34, 0.24, 0),
  K(0.125, 0.62, 15, 2.2, 0, 1.3, 0.6, 32, 0.2, 0),
  K(0.155, 0.95, 24, 2.4, 0, 1.3, 0.5, 33, -0.02, 0),
  K(0.19, 1.45, 30, 3.0, 0, 1.25, 0.3, 34, -0.03, 0),
  K(0.25, 1.6, 30, 3.0, 0, 1.25, 0.3, 34, -0.03, 0),
  K(0.28, 1.2, 13, 2.0, 1.0, 1.3, 1.4, 31, 0, 0),
  K(0.31, 1.05, 11, 1.8, 1.1, 1.25, 1.5, 30, 0, 0),
  K(0.35, 1.05, 11, 1.8, 1.1, 1.25, 1.5, 30, 0, 0),
  K(0.378, 1.2, 12, 2.6, 0, 1.2, 1.0, 32, -0.1, 0),
  K(0.42, 2.0, 22, 26, 0, 0, 4, 36, -0.28, -0.16),
  K(0.46, 2.9, 16, 72, 0, 0, 8, 38, -0.3, -0.16),
  K(0.49, 2.9, 16, 72, 0, 0, 8, 38, -0.3, -0.16),
  K(0.55, -2.2, 17, 3.6, 0, 1.2, 1.0, 34, 0, 0),
  K(0.6, -1.3, 16, 2.4, 0, 1.2, 0.8, 34, 0, 0),
  K(0.64, -0.95, 17, 2.6, 0, 1.2, 0.6, 33, 0, 0),
  K(0.7, -2.1, 21, 3.0, 0, 1.3, 0.5, 32, -0.1, 0),
  K(0.75, -2.4, 21, 3.2, 0, 1.3, 0.5, 32, -0.1, 0),
  K(0.8, -1.4, 19, 2.8, 0, 1.3, 0.5, 32, 0, 0),
  K(0.85, -0.8, 19, 2.6, 0, 1.3, 0.5, 32, 0, 0),
  K(0.875, -0.7, 19, 2.7, 0, 1.3, 0.5, 32, 0, 0),
  K(0.92, -0.8, 20, 2.8, 0, 1.4, 0.8, 32, 0.2, 0),
  K(0.965, -0.95, 22, 3.0, 0, 1.5, 1.0, 32, 0.2, 0),
  K(1.0, -1.05, 24, 3.6, 0, 1.5, 1.0, 34, 0.2, 0),
];
const camChan = {
  th: channel(camKeys.map((k) => [k.p, k.th])),
  R: channel(camKeys.map((k) => [k.p, k.R])),
  H: channel(camKeys.map((k) => [k.p, k.H])),
  tx: channel(camKeys.map((k) => [k.p, k.tx])),
  ty: channel(camKeys.map((k) => [k.p, k.ty])),
  tz: channel(camKeys.map((k) => [k.p, k.tz])),
  fov: channel(camKeys.map((k) => [k.p, k.fov])),
  sx: channel(camKeys.map((k) => [k.p, k.sx])),
  sy: channel(camKeys.map((k) => [k.p, k.sy])),
};

// --- world layers -----------------------------------------------------
const routeAlpha = channel([[0, 0], [0.135, 0], [0.19, 1], [0.8, 1], [0.95, 0.7], [1, 0.7]]);
const routeReach = channel([[0, 0], [0.135, 0], [0.24, 300], [1, 300]]);
const pinsAlpha = channel([[0, 0], [0.15, 0], [0.2, 1], [1, 1]]);
const gridAlpha = channel([[0, 0], [0.37, 0], [0.43, 1], [0.5, 1], [0.56, 0]]);
const geoAlpha = channel([[0, 0], [0.19, 0], [0.23, 1], [0.44, 1], [0.5, 0], [0.9, 0], [0.94, 1], [1, 1]]);
const scanAlpha = channel([[0, 0], [0.285, 0], [0.3, 1], [0.352, 1], [0.365, 0], [1, 0]]);
const flashAmt = channel([[0, 0], [0.28, 0], [0.292, 1], [0.362, 1], [0.375, 0], [1, 0]]);
const kidProgress = channel([[0, 0], [0.292, 0], [0.352, 1], [1, 1]]);
const moodIdx = channel([[0, 0], [0.12, 0.3], [0.25, 1], [0.375, 1.2], [0.46, 2], [0.52, 2.3], [0.65, 3], [0.8, 3.2], [0.9, 4], [1, 4]]);

/** Reference speed shape: normalised derivative of busS. */
const EPS = 0.002;
let maxDs = 0;
for (let i = 0; i <= 500; i++) {
  const q = i / 500;
  maxDs = Math.max(maxDs, (busS(clamp(q + EPS)) - busS(clamp(q - EPS))) / (2 * EPS));
}

export interface Sample {
  p: number;
  s: number;
  speed01: number; // 0..1 normalised speed
  accel: number; // signed
  th: number;
  R: number;
  H: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
  sx: number;
  sy: number;
  routeAlpha: number;
  routeReach: number;
  pinsAlpha: number;
  gridAlpha: number;
  geoAlpha: number;
  scanAlpha: number;
  flashAmt: number;
  kid: number;
  mood: number;
}

export function createSample(): Sample {
  return {
    p: 0, s: 0, speed01: 0, accel: 0, th: 0, R: 0, H: 0, tx: 0, ty: 0, tz: 0, fov: 35, sx: 0, sy: 0,
    routeAlpha: 0, routeReach: 0, pinsAlpha: 0, gridAlpha: 0, geoAlpha: 0, scanAlpha: 0, flashAmt: 0, kid: 0, mood: 0,
  };
}

export function sampleTimeline(p: number, out: Sample): Sample {
  p = clamp(p);
  out.p = p;
  out.s = busS(p);
  const v = (busS(clamp(p + EPS)) - busS(clamp(p - EPS))) / (2 * EPS);
  const v2 = (busS(clamp(p + EPS * 3)) - busS(clamp(p - EPS * 3))) / (6 * EPS);
  const vPrev = (busS(clamp(p - 0.004)) - busS(clamp(p - 0.008))) / 0.004;
  const vNext = (busS(clamp(p + 0.008)) - busS(clamp(p + 0.004))) / 0.004;
  out.speed01 = clamp(v / maxDs);
  out.accel = clamp((vNext - vPrev) / maxDs, -1, 1);
  void v2;
  out.th = camChan.th(p);
  out.R = camChan.R(p);
  out.H = camChan.H(p);
  out.tx = camChan.tx(p);
  out.ty = camChan.ty(p);
  out.tz = camChan.tz(p);
  out.fov = camChan.fov(p);
  out.sx = camChan.sx(p);
  out.sy = camChan.sy(p);
  out.routeAlpha = routeAlpha(p);
  out.routeReach = routeReach(p);
  out.pinsAlpha = pinsAlpha(p);
  out.gridAlpha = gridAlpha(p);
  out.geoAlpha = geoAlpha(p);
  out.scanAlpha = scanAlpha(p);
  out.flashAmt = flashAmt(p);
  out.kid = kidProgress(p);
  out.mood = moodIdx(p);
  return out;
}

export const CHAPTERS = [
  { id: 1, label: "Journey", name: "The Journey Begins" },
  { id: 2, label: "Tracking", name: "Live Tracking" },
  { id: 3, label: "Boarding", name: "Verified Boarding" },
  { id: 4, label: "Control Centre", name: "One Control Centre" },
  { id: 5, label: "Safety", name: "Safety and Compliance" },
  { id: 6, label: "Connected Apps", name: "Connected Parents and Drivers" },
  { id: 7, label: "Operations", name: "Smart Operations and Payments" },
  { id: 8, label: "Arrival", name: "The Arrival" },
] as const;

export const CHAPTER_COUNT = CHAPTERS.length;
export const chapterStart = (i: number) => i / CHAPTER_COUNT;
export const chapterIndex = (p: number) => Math.min(CHAPTER_COUNT - 1, Math.max(0, Math.floor(p * CHAPTER_COUNT + 1e-6)));
