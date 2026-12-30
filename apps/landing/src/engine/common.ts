import * as THREE from "three";

/** Deterministic PRNG so the world is identical on every load. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Tier = "high" | "medium" | "low";

export interface QualitySettings {
  tier: Tier;
  shadowMap: number;
  maxPixelRatio: number;
  density: number; // environment density multiplier
  particles: number;
  busDetail: number; // radial segments multiplier
  shadowRange: number;
}

export function detectTier(): Tier {
  const w = window.innerWidth;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (w < 720) return "low";
  if (w < 1100 || coarse) return "medium";
  return "high";
}

export function qualityFor(tier: Tier): QualitySettings {
  switch (tier) {
    case "high":
      return { tier, shadowMap: 2048, maxPixelRatio: 2, density: 1, particles: 260, busDetail: 1, shadowRange: 46 };
    case "medium":
      return { tier, shadowMap: 1536, maxPixelRatio: 1.6, density: 0.7, particles: 140, busDetail: 0.75, shadowRange: 42 };
    default:
      return { tier, shadowMap: 1024, maxPixelRatio: 1.35, density: 0.45, particles: 60, busDetail: 0.55, shadowRange: 38 };
  }
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const COLORS = {
  yellow: 0xffd21f,
  black: 0x080a0c,
  charcoal: 0x1b1f22,
  white: 0xf5f5f2,
  red: 0xf04444,
};

/** Disposes every geometry / material / texture beneath an object. */
export function disposeTree(root: THREE.Object3D) {
  const mats = new Set<THREE.Material>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mm = m.material as THREE.Material | THREE.Material[] | undefined;
    if (mm) (Array.isArray(mm) ? mm : [mm]).forEach((x) => mats.add(x));
  });
  mats.forEach((m) => {
    for (const k of Object.keys(m)) {
      const v = (m as unknown as Record<string, unknown>)[k];
      if (v instanceof THREE.Texture) v.dispose();
    }
    m.dispose();
  });
}
