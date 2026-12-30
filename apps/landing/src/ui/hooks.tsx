import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { store, type Frame } from "../store";
import { CHAPTER_COUNT } from "../engine/timeline";

const cl = (v: number) => Math.min(1, Math.max(0, v));
const sm = (a: number, b: number, v: number) => {
  const t = cl((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function chapterVisibility(i: number, p: number) {
  const a = i / CHAPTER_COUNT;
  const b = (i + 1) / CHAPTER_COUNT;
  const fin = i === 0 ? 1 : sm(a - 0.006, a + 0.016, p);
  const fout = i === CHAPTER_COUNT - 1 ? 1 : 1 - sm(b - 0.016, b + 0.006, p);
  const e = fin < 1 ? -(1 - fin) : 1 - fout;
  return { v: fin * fout, e };
}

/** A fixed full-screen layer whose opacity / local progress are driven by the shared timeline. */
export function Layer({ index, className = "", children, label }: { index: number; className?: string; children: ReactNode; label?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    return store.subscribe((f) => {
      const el = ref.current;
      if (!el) return;
      const { v, e } = chapterVisibility(index, f.p);
      const lp = cl((f.p - index / CHAPTER_COUNT) * CHAPTER_COUNT);
      el.style.setProperty("--lp", lp.toFixed(4));
      el.style.setProperty("--e", e.toFixed(4));
      el.style.setProperty("--v", v.toFixed(3));
      el.style.opacity = v.toFixed(3);
      el.style.visibility = v < 0.004 ? "hidden" : "visible";
    });
  }, [index]);
  return (
    <section ref={ref} className={`layer ${className}`} aria-label={label} data-chapter={index + 1}>
      {children}
    </section>
  );
}

/** Updates an element's text from the frame without causing React re-renders. */
export function Live({ get, className, style }: { get: (f: Frame) => string; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef("");
  useEffect(() => {
    return store.subscribe((f) => {
      const s = get(f);
      if (s !== last.current && ref.current) {
        last.current = s;
        ref.current.textContent = s;
      }
    });
  }, [get]);
  return <span ref={ref} className={className} style={style} />;
}

/** Runs a callback every frame, for imperative DOM updates (SVG, bars, ...). */
export function useFrame(fn: (f: Frame) => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => store.subscribe((f) => ref.current(f)), []);
}

// ---- tiny modal store -------------------------------------------------------
export type ModalMode = "signin" | "start" | null;
let modal: ModalMode = null;
const listeners = new Set<() => void>();
export const openModal = (m: ModalMode) => {
  modal = m;
  listeners.forEach((l) => l());
};
export function useModal() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => modal,
  );
}
