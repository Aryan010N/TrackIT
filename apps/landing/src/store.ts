import Lenis from "lenis";
import { CHAPTER_COUNT, chapterIndex, chapterStart, createSample, sampleTimeline, type Sample } from "./engine/timeline";

/**
 * Central timeline clock. One requestAnimationFrame loop owns:
 *  - the Lenis smooth scroller
 *  - the damped progress value p (0 -> 1)
 *  - the sampled timeline state
 * Both the Three.js engine and every HUD component subscribe to it, so the whole
 * experience is driven by a single shared progress value without React re-renders.
 */
export interface Frame {
  p: number;
  target: number;
  time: number;
  dt: number;
  chapter: number;
  lp: number; // local chapter progress 0..1
  speedKmh: number;
  sample: Sample;
  reduced: boolean;
}

type Sub = (f: Frame) => void;

class Store {
  frame: Frame = {
    p: 0,
    target: 0,
    time: 0,
    dt: 0,
    chapter: 0,
    lp: 0,
    speedKmh: 0,
    sample: createSample(),
    reduced: false,
  };
  private subs = new Set<Sub>();
  private lenis: Lenis | null = null;
  private raf = 0;
  private last = 0;
  private running = false;
  private onScroll = () => this.readScroll();
  private onResize = () => this.readScroll();

  get reduced() {
    return this.frame.reduced;
  }

  subscribe(fn: Sub) {
    this.subs.add(fn);
    fn(this.frame);
    return () => {
      this.subs.delete(fn);
    };
  }

  private maxScroll() {
    return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  private readScroll() {
    const y = this.lenis ? this.lenis.scroll : window.scrollY;
    this.frame.target = Math.min(1, Math.max(0, y / this.maxScroll()));
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.frame.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!this.frame.reduced) {
      this.lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.4 });
      this.lenis.on("scroll", this.onScroll);
    } else {
      window.addEventListener("scroll", this.onScroll, { passive: true });
    }
    window.addEventListener("resize", this.onResize);
    this.readScroll();
    this.frame.p = this.frame.target;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.lenis?.raf(now);
      this.tick(now / 1000, dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private tick(time: number, dt: number) {
    const f = this.frame;
    if (f.reduced) f.p = f.target;
    else {
      f.p += (f.target - f.p) * (1 - Math.exp(-dt * 7.5));
      if (Math.abs(f.target - f.p) < 1e-5) f.p = f.target;
    }
    f.time = time;
    f.dt = dt;
    f.chapter = chapterIndex(f.p);
    f.lp = Math.min(1, Math.max(0, (f.p - chapterStart(f.chapter)) * CHAPTER_COUNT));
    sampleTimeline(f.p, f.sample);
    f.speedKmh = f.sample.speed01 * 34;
    this.subs.forEach((fn) => fn(f));
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.lenis?.destroy();
    this.lenis = null;
    window.removeEventListener("scroll", this.onScroll);
    window.removeEventListener("resize", this.onResize);
  }

  scrollToProgress(p: number, immediate = false) {
    const y = Math.min(1, Math.max(0, p)) * this.maxScroll();
    if (this.lenis) this.lenis.scrollTo(y, { duration: immediate ? 0 : 2.2, easing: (t: number) => 1 - Math.pow(1 - t, 4), immediate });
    else window.scrollTo({ top: y, behavior: "auto" });
  }

  scrollToChapter(i: number) {
    // land slightly inside the chapter so its UI is fully visible
    this.scrollToProgress(i === 0 ? 0 : chapterStart(i) + 0.012);
  }
}

export const store = new Store();
