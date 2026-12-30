import { useEffect, useRef, useState } from "react";
import { CHAPTERS, CHAPTER_COUNT } from "../engine/timeline";
import { store } from "../store";
import { openModal, useFrame, useModal } from "./hooks";

const NAV = [
  { label: "Platform", ch: 3 },
  { label: "Features", ch: 1 },
  { label: "For Schools", ch: 4 },
  { label: "For Parents", ch: 2 },
  { label: "For Drivers", ch: 5 },
];

export function Logo({ className = "" }: { className?: string }) {
  return (
    <button onClick={() => store.scrollToChapter(0)} className={`flex items-center gap-2.5 ${className}`} aria-label="TRACKIT — back to start">
      <span className="relative grid h-7 w-7 place-items-center bg-brand text-ink">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 17V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10" />
          <path d="M4 12h16M7 17.5v1.5M17 17.5v1.5" />
        </svg>
      </span>
      <span className="display text-[26px] leading-none tracking-[0.04em] text-bone">
        TRACK<span className="text-brand">IT</span>
      </span>
    </button>
  );
}

export function Nav() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  useFrame((f) => {
    const el = ref.current;
    if (!el) return;
    const g = Math.min(1, f.p * 40);
    el.style.setProperty("--g", g.toFixed(3));
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const go = (ch: number) => {
    setOpen(false);
    store.scrollToChapter(ch);
  };
  return (
    <header
      ref={ref}
      className="fixed inset-x-0 top-0 z-50"
      style={{ ["--g" as string]: 0, background: "linear-gradient(180deg, rgba(8,10,12,calc(0.55 + var(--g) * 0.15)), rgba(8,10,12,calc(var(--g) * 0.55)))", backdropFilter: "blur(calc(var(--g) * 14px))", WebkitBackdropFilter: "blur(calc(var(--g) * 14px))", borderBottom: "1px solid rgba(255,255,255,calc(var(--g) * 0.08))" }}
    >
      <div className="mx-auto flex h-[64px] max-w-[1800px] items-center justify-between px-5 md:px-[4.5vw]">
        <Logo />
        <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary">
          {NAV.map((n) => (
            <button key={n.label} onClick={() => go(n.ch)} className="font-mono text-[11px] uppercase tracking-[0.16em] text-bone/75 transition-colors hover:text-brand">
              {n.label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          <button onClick={() => openModal("signin")} className="hidden px-3 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-bone/80 hover:text-brand sm:block">
            Sign In
          </button>
          <button onClick={() => openModal("start")} className="btn-y !px-4 !py-2.5">
            Get Started
          </button>
          <button className="grid h-10 w-10 place-items-center border border-white/15 lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span className="relative block h-3 w-5">
              <span className={`absolute left-0 h-px w-5 bg-bone transition-all ${open ? "top-1.5 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 top-1.5 h-px w-5 bg-bone transition-opacity ${open ? "opacity-0" : ""}`} />
              <span className={`absolute left-0 h-px w-5 bg-bone transition-all ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
            </span>
          </button>
        </div>
      </div>
      {open && (
        <div className="glass anim-in mx-4 mb-3 p-4 lg:hidden">
          {NAV.map((n) => (
            <button key={n.label} onClick={() => go(n.ch)} className="block w-full border-b border-white/5 py-3 text-left font-mono text-xs uppercase tracking-[0.16em] text-bone/85 last:border-0">
              {n.label}
            </button>
          ))}
          <button onClick={() => (setOpen(false), openModal("signin"))} className="block w-full py-3 text-left font-mono text-xs uppercase tracking-[0.16em] text-brand">
            Sign In
          </button>
        </div>
      )}
    </header>
  );
}

/** Vertical chapter rail (right) + bottom progress readout. */
export function ChapterRail() {
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const barRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const railFill = useRef<HTMLDivElement>(null);
  const lastCh = useRef(-1);
  useFrame((f) => {
    if (barRef.current) barRef.current.style.transform = `scaleX(${f.p.toFixed(4)})`;
    if (railFill.current) railFill.current.style.transform = `scaleY(${f.p.toFixed(4)})`;
    if (f.chapter !== lastCh.current) {
      lastCh.current = f.chapter;
      itemRefs.current.forEach((b, i) => b && (b.dataset.active = i === f.chapter ? "1" : "0"));
      if (numRef.current) numRef.current.textContent = String(f.chapter + 1).padStart(2, "0");
      if (nameRef.current) nameRef.current.textContent = CHAPTERS[f.chapter].name;
    }
  });
  return (
    <>
      <nav className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 md:block lg:right-[2.4vw]" aria-label="Chapters">
        <div className="relative">
          <div className="absolute bottom-2 right-[5px] top-2 w-px bg-white/10" />
          <div ref={railFill} className="absolute bottom-2 right-[5px] top-2 w-px origin-top bg-brand" style={{ transform: "scaleY(0)" }} />
          <ul className="relative flex flex-col gap-3.5">
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <button
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  data-active={i === 0 ? "1" : "0"}
                  onClick={() => store.scrollToChapter(i)}
                  className="group flex w-full items-center justify-end gap-3 text-right font-mono text-[10px] uppercase tracking-[0.16em] text-mute transition-colors hover:text-bone data-[active=1]:text-brand"
                  aria-label={`Chapter ${c.id}: ${c.label}`}
                >
                  <span className="hidden opacity-0 transition-opacity group-hover:opacity-100 group-data-[active=1]:opacity-100 xl:block">
                    <span className="text-bone/40 group-data-[active=1]:text-brand/70">{String(c.id).padStart(2, "0")}</span> {c.label}
                  </span>
                  <span className="relative grid h-[11px] w-[11px] place-items-center">
                    <span className="h-[7px] w-[7px] rounded-full border border-current bg-ink transition-all group-data-[active=1]:h-[11px] group-data-[active=1]:w-[11px] group-data-[active=1]:bg-brand" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      {/* bottom progress */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-5 pb-4 md:px-[4.5vw] md:pb-5">
        <div className="flex items-end justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-mute">
          <div className="flex items-baseline gap-2">
            <span ref={numRef} className="text-xl font-bold leading-none text-brand">01</span>
            <span className="text-bone/40">/ {String(CHAPTER_COUNT).padStart(2, "0")}</span>
            <span ref={nameRef} className="ml-2 hidden text-bone/70 sm:inline">The Journey Begins</span>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <span className="relative block h-5 w-px overflow-hidden bg-white/20">
              <span className="absolute inset-x-0 h-2 bg-brand" style={{ animation: "cue 1.6s linear infinite" }} />
            </span>
            Scroll
          </div>
        </div>
        <div className="mt-2 h-px w-full bg-white/12">
          <div ref={barRef} className="h-full origin-left bg-brand" style={{ transform: "scaleX(0)" }} />
        </div>
      </div>
    </>
  );
}

export function Modal() {
  const mode = useModal();
  const [done, setDone] = useState(false);
  const [role, setRole] = useState("School");
  useEffect(() => {
    setDone(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && openModal(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);
  if (!mode) return null;
  const isStart = mode === "start";
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => openModal(null)} role="dialog" aria-modal="true" aria-label={isStart ? "Get started" : "Sign in"}>
      <div className="glass anim-in w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="eyebrow">{isStart ? "Get started" : "Sign in"}</div>
            <h2 className="display mt-2 text-4xl">{isStart ? "Request a TRACKIT walkthrough" : "Welcome back"}</h2>
          </div>
          <button onClick={() => openModal(null)} className="text-2xl leading-none text-mute hover:text-bone" aria-label="Close">
            ×
          </button>
        </div>
        {done ? (
          <div className="mt-6">
            <div className="flex items-center gap-3 text-ok">
              <span className="grid h-8 w-8 place-items-center rounded-full border border-ok">✓</span>
              <span className="font-semibold">{isStart ? "Request noted" : "Demo sign-in complete"}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-mute">This is a prototype front-end: no account or server is connected, so nothing was sent. Live GPS (Firebase) and payment integrations are not connected in this build.</p>
            <button className="btn-y mt-5" onClick={() => openModal(null)}>
              Back to the journey
            </button>
          </div>
        ) : (
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setDone(true);
            }}
          >
            {isStart && (
              <div>
                <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-mute">I am a</div>
                <div className="grid grid-cols-3 gap-2">
                  {["School", "Parent", "Operator"].map((r) => (
                    <button type="button" key={r} onClick={() => setRole(r)} className={`border px-2 py-2.5 text-xs font-semibold uppercase tracking-wider ${role === r ? "border-brand bg-brand text-ink" : "border-white/15 text-bone/80 hover:border-brand/60"}`}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-mute">Email</span>
              <input required type="email" placeholder="you@school.edu" className="w-full border border-white/15 bg-ink/70 px-3 py-3 text-sm outline-none placeholder:text-mute/60 focus:border-brand" />
            </label>
            {!isStart && (
              <label className="block">
                <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-mute">Password</span>
                <input required type="password" placeholder="••••••••" className="w-full border border-white/15 bg-ink/70 px-3 py-3 text-sm outline-none placeholder:text-mute/60 focus:border-brand" />
              </label>
            )}
            <button type="submit" className="btn-y w-full justify-center">
              {isStart ? "Request walkthrough" : "Sign in"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
