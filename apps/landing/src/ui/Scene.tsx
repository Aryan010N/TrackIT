import { useEffect, useRef, useState } from "react";
import { Engine } from "../engine/Engine";
import { LANDMARKS } from "../engine/path";
import { store } from "../store";

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Static, still-attractive stand-in when WebGL is unavailable. */
function StaticFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-ink">
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 70% 40%, rgba(255,210,31,0.18), transparent 55%), linear-gradient(#0b0e11, #14181b 60%, #1b1f22)" }} />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <path d="M380 600 L470 300 L530 300 L760 600 Z" fill="#1d2124" />
        <path d="M500 300 L500 600" stroke="#ffd21f" strokeWidth="3" strokeDasharray="22 18" opacity=".8" />
        <g transform="translate(430 300)">
          <rect x="0" y="40" width="250" height="110" rx="12" fill="#f6b300" />
          <rect x="22" y="58" width="180" height="34" rx="6" fill="#10171b" />
          <rect x="0" y="110" width="250" height="8" fill="#0b0c0d" />
          <rect x="-24" y="132" width="52" height="20" fill="#0b0c0d" />
          <circle cx="62" cy="152" r="26" fill="#0e0e0e" />
          <circle cx="62" cy="152" r="12" fill="#b9bec3" />
          <circle cx="196" cy="152" r="26" fill="#0e0e0e" />
          <circle cx="196" cy="152" r="12" fill="#b9bec3" />
        </g>
      </svg>
      <div className="absolute bottom-24 left-1/2 -translate-x-1/2 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-mute">3D view unavailable on this device — showing static preview</div>
    </div>
  );
}

export function Scene() {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "fallback">("loading");

  useEffect(() => {
    if (!webglAvailable()) {
      setState("fallback");
      return;
    }
    const el = host.current!;
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 h-full w-full";
    canvas.setAttribute("aria-hidden", "true");
    el.appendChild(canvas);
    let engine: Engine | null = null;
    let unsub: (() => void) | null = null;
    let cancelled = false;
    let onResize: (() => void) | null = null;

    Engine.create(canvas, LANDMARKS.start)
      .then((e) => {
        if (cancelled) {
          e.dispose();
          return;
        }
        engine = e;
        unsub = store.subscribe((f) => engine?.render(f.sample, f.time, f.dt, f.reduced));
        onResize = () => engine?.resize();
        window.addEventListener("resize", onResize);
        requestAnimationFrame(() => requestAnimationFrame(() => !cancelled && setState("ready")));
      })
      .catch((err) => {
        console.error("TRACKIT: WebGL init failed", err);
        if (!cancelled) setState("fallback");
      });

    return () => {
      cancelled = true;
      unsub?.();
      if (onResize) window.removeEventListener("resize", onResize);
      engine?.dispose();
      canvas.remove();
    };
  }, []);

  return (
    <>
      <div ref={host} className="fixed inset-0 z-0 bg-ink">
        {state === "fallback" && <StaticFallback />}
      </div>
      {/* cinematic vignette + grain, sits above the canvas but below the interface */}
      <div
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%), linear-gradient(180deg, rgba(8,10,12,0.55), transparent 16%, transparent 80%, rgba(8,10,12,0.6))" }}
      />
      <div className={`fixed inset-0 z-[60] flex items-center justify-center bg-ink transition-opacity duration-700 ${state === "loading" ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <div className="text-center">
          <div className="display text-5xl tracking-wide text-bone">
            TRACK<span className="text-brand">IT</span>
          </div>
          <div className="mx-auto mt-5 h-px w-48 overflow-hidden bg-white/10">
            <div className="h-full w-1/2 bg-brand" style={{ animation: "cue 1.1s linear infinite", transform: "translateX(0)" }} />
          </div>
          <div className="mt-3 font-mono text-[10px] uppercase tracking-[0.25em] text-mute">Building the road…</div>
        </div>
      </div>
    </>
  );
}
