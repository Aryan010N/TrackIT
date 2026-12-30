import { useEffect, useState, type ReactNode } from "react";
import { Layer } from "../hooks";
import { Stage, Title } from "../atoms";

const PW = 250;
const PH = 500;

function usePhoneScale(count: number) {
  const calc = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w < 768) return Math.max(0.5, Math.min(0.82, (h * 0.5) / PH, (w - 40) / PW));
    return Math.max(0.55, Math.min(1, (h - 230) / PH, (w * 0.4) / (PW * count + 16)));
  };
  const [s, setS] = useState(calc);
  useEffect(() => {
    const on = () => setS(calc());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return s;
}

function Phone({ label, scale, children }: { label: string; scale: number; children: ReactNode }) {
  return (
    <div className="pa">
      <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
        <span className="h-1.5 w-1.5 bg-brand" />
        {label}
      </div>
      <div style={{ width: PW * scale, height: PH * scale }}>
        <div className="relative overflow-hidden rounded-[34px] border-[7px] border-[#0d0f10] bg-[#0f1214] shadow-[0_30px_80px_rgba(0,0,0,.6),0_0_0_1px_rgba(255,255,255,.12)]" style={{ width: PW, height: PH, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <div className="absolute left-1/2 top-1.5 z-10 h-[18px] w-[72px] -translate-x-1/2 rounded-full bg-black" />
          <div className="flex h-full flex-col pt-7 text-bone">{children}</div>
        </div>
      </div>
    </div>
  );
}

function TabBar({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (t: string) => void }) {
  return (
    <div className="mt-auto grid border-t border-white/10 bg-black/40" style={{ gridTemplateColumns: `repeat(${tabs.length},1fr)` }}>
      {tabs.map((t) => (
        <button key={t} onClick={() => onChange(t)} aria-pressed={value === t} className={`py-3.5 font-mono text-[10px] uppercase tracking-wider ${value === t ? "text-brand" : "text-mute"}`}>
          {t}
        </button>
      ))}
    </div>
  );
}

function Banner({ tone, children }: { tone: "warn" | "info"; children: ReactNode }) {
  return <div className={`anim-in mx-3 mb-2 border-l-2 px-2.5 py-2 text-[11px] leading-snug ${tone === "warn" ? "border-brand bg-brand/10 text-bone" : "border-white/40 bg-white/5 text-bone"}`}>{children}</div>;
}

function ParentApp({ scale, delay, sub }: { scale: number; delay: boolean; sub: boolean }) {
  const [tab, setTab] = useState("Live");
  const [child, setChild] = useState("Aarav");
  const [absent, setAbsent] = useState<Record<string, boolean>>({});
  const [sos, setSos] = useState(false);
  return (
    <Phone label="Parent App" scale={scale}>
      <div className="flex items-center justify-between px-3.5 pb-2">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-mute">Good morning</div>
          <div className="text-[15px] font-bold">{child} · Class 5B</div>
        </div>
        <div className="grid h-7 w-7 place-items-center bg-brand text-[11px] font-black text-ink">T</div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === "Live" && (
          <div className="anim-in">
            {delay && <Banner tone="warn"><b>Your bus is running 10 minutes late.</b><br />Driver delay notification · R-12</Banner>}
            {sub && <Banner tone="info"><b>Substitute driver assigned:</b> Ramesh K. replaces Suresh P. today.</Banner>}
            <div className="mx-3 overflow-hidden border border-white/10">
              <svg viewBox="0 0 220 110" className="block w-full bg-[#0b0d0f]">
                <path d="M0 80 H220 M60 0 V110 M150 0 V110" stroke="#1f2428" strokeWidth="6" />
                <path d="M10 95 C50 90 70 60 110 58 S180 30 210 16" stroke="#ffd21f" strokeWidth="3" fill="none" strokeLinecap="round" />
                <circle cx="105" cy="59" r="9" fill="#ffd21f" opacity=".25"><animate attributeName="r" values="5;13;5" dur="2s" repeatCount="indefinite" /></circle>
                <rect x="97" y="54" width="16" height="9" rx="2" fill="#ffd21f" stroke="#080a0c" />
                <circle cx="210" cy="16" r="4" fill="#080a0c" stroke="#fff" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="mx-3 mt-2 flex items-end justify-between">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-wider text-mute">Arrival estimate</div>
                <div className="font-display text-[34px] font-bold leading-none text-brand">{delay ? "17" : "7"} <span className="text-base text-bone">min</span></div>
              </div>
              <div className="text-right font-mono text-[9px] text-mute">Maple Residency<br />GPS 4 s ago</div>
            </div>
            <div className="mx-3 mt-2.5 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between border border-white/10 bg-white/5 px-2.5 py-2">
                <span>{sub ? "Ramesh K." : "Suresh Patil"} <span className="text-mute">· Driver</span></span>
                <span className="chip text-ok">Verified</span>
              </div>
              <div className="flex items-center justify-between border border-white/10 bg-white/5 px-2.5 py-2">
                <span className="font-mono">MH12 TK 2041</span>
                <span className="chip text-ok">Vehicle verified</span>
              </div>
              <div className="border border-white/10 bg-white/5 px-2.5 py-2"><b className="text-brand">BOARDING VERIFIED</b><br /><span className="text-bone/75">Your child has boarded the school bus.</span></div>
            </div>
          </div>
        )}
        {tab === "Child" && (
          <div className="anim-in px-3">
            <div className="font-mono text-[9px] uppercase tracking-wider text-mute">Switch child</div>
            <div className="mt-1.5 flex gap-2">
              {["Aarav", "Diya"].map((c) => (
                <button key={c} onClick={() => setChild(c)} aria-pressed={child === c} className={`flex-1 border py-2.5 text-[12px] font-semibold ${child === c ? "border-brand bg-brand text-ink" : "border-white/15 text-bone"}`}>{c}</button>
              ))}
            </div>
            <div className="mt-3 border border-white/10 bg-white/5 p-2.5 text-[11px]">
              <div className="flex justify-between"><span className="text-mute">Today</span><span>{absent[child] ? "On leave" : "Boarded 07:12"}</span></div>
              <div className="mt-1 flex justify-between"><span className="text-mute">Route</span><span>R-12 · Stop 2</span></div>
            </div>
            <button onClick={() => setAbsent((a) => ({ ...a, [child]: !a[child] }))} className={`mt-2.5 w-full border py-3 text-[12px] font-bold uppercase tracking-wider ${absent[child] ? "border-ok text-ok" : "border-brand text-brand"}`}>
              {absent[child] ? "✓ Leave marked — stop will be skipped" : "Mark leave / absence"}
            </button>
            <div className="mt-3 font-mono text-[9px] uppercase tracking-wider text-mute">Trip history</div>
            {[["Mon", "07:12 → 07:41", "On time"], ["Tue", "07:14 → 07:45", "+4 min"], ["Wed", "07:11 → 07:40", "On time"]].map(([d, t, s]) => (
              <div key={d} className="flex justify-between border-b border-white/5 py-1.5 text-[11px]"><span className="text-mute">{d}</span><span className="font-mono">{t}</span><span>{s}</span></div>
            ))}
          </div>
        )}
        {tab === "SOS" && (
          <div className="anim-in flex h-full flex-col items-center px-4 pt-4 text-center">
            <div className="text-[12px] text-bone/80">Emergency SOS</div>
            <button onClick={() => setSos((s) => !s)} className={`mt-4 grid h-28 w-28 place-items-center rounded-full border-4 border-white/20 bg-sos text-2xl font-black tracking-wider shadow-[0_0_50px_rgba(240,68,68,.5)] ${sos ? "" : "anim-warn"}`} aria-pressed={sos}>
              SOS
            </button>
            <div className="mt-4 text-[11px] leading-relaxed text-bone/80">
              {sos ? <b className="text-sos">Demo: alert raised to the school transport admin with live vehicle location. Tap again to cancel.</b> : "Tap to raise an SOS alert to the school transport admin with live vehicle location."}
            </div>
          </div>
        )}
      </div>
      <TabBar tabs={["Live", "Child", "SOS"]} value={tab} onChange={setTab} />
    </Phone>
  );
}

function DriverApp({ scale, delay, sub, onDelay }: { scale: number; delay: boolean; sub: boolean; onDelay: () => void }) {
  const [tab, setTab] = useState("Route");
  const [nav, setNav] = useState(false);
  return (
    <Phone label="Driver App" scale={scale}>
      <div className="flex items-center justify-between px-3.5 pb-2">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-mute">Active route</div>
          <div className="text-[15px] font-bold">R-12 Greenfield N.</div>
        </div>
        <span className="chip text-ok">On trip</span>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === "Route" && (
          <div className="anim-in px-3">
            {sub && <Banner tone="info"><b>Assignment changed:</b> you are the substitute driver for MH12 TK 2041.</Banner>}
            <div className="border border-white/10 bg-white/5 p-2.5">
              <div className="font-mono text-[9px] uppercase tracking-wider text-mute">Next stop</div>
              <div className="text-[14px] font-bold">Maple Residency</div>
              <div className="mt-1 text-[11px] text-bone/75">0.8 km · traffic-aware ETA 4 min</div>
            </div>
            <button onClick={() => setNav((n) => !n)} className={`mt-2 w-full py-3 text-[12px] font-bold uppercase tracking-wider ${nav ? "border border-brand text-brand" : "bg-brand text-ink"}`}>
              {nav ? "Navigating… tap to stop" : "Start navigation"}
            </button>
            <button onClick={onDelay} className="mt-2 w-full border border-white/20 py-3 text-[12px] font-bold uppercase tracking-wider text-bone">
              {delay ? "✓ Delay broadcast sent" : "Notify delay · 10 min"}
            </button>
            {delay && <div className="anim-in mt-2 border-l-2 border-ok bg-ok/10 px-2.5 py-2 text-[11px]"><b>Your bus is running 10 minutes late.</b><br />Notification sent to parents on this route.</div>}
            <div className="mt-2.5 font-mono text-[9px] uppercase tracking-wider text-mute">Stops</div>
            {["Greenfield N. Gate ✓", "Maple Residency", "Lakeview Society", "School"].map((s, i) => (
              <div key={s} className="flex items-center gap-2 py-1 text-[11px]"><span className={`grid h-4 w-4 place-items-center text-[9px] font-bold ${i === 0 ? "bg-ok text-ink" : "border border-white/30 text-mute"}`}>{i + 1}</span>{s}</div>
            ))}
          </div>
        )}
        {tab === "Students" && (
          <div className="anim-in px-3 text-[11px]">
            <div className="mb-2 flex justify-between font-mono text-[9px] uppercase tracking-wider text-mute"><span>Attendance</span><span className="text-brand">18 / 24 · RFID/BLE</span></div>
            {[["Aarav K.", "Boarded · RFID", true], ["Diya M.", "Boarded · BLE", true], ["Kabir S.", "On leave · skipped", false], ["Meera P.", "Boarded · RFID", true], ["Rohan T.", "Awaiting", false]].map(([n, s, ok]) => (
              <div key={n as string} className="flex items-center justify-between border-b border-white/5 py-2">
                <span>{n}</span>
                <span className={ok ? "text-ok" : "text-mute"}>{ok ? "✓ " : ""}{s}</span>
              </div>
            ))}
            <div className="mt-2 text-[10px] text-mute">Boarding is verified by tag scans, not by manual entry alone.</div>
          </div>
        )}
        {tab === "Logs" && (
          <div className="anim-in space-y-1.5 px-3 text-[11px]">
            {[["Odometer", "48,230 km"], ["Fuel entry", "32 L · ₹3,040"], ["Maintenance", "Brake check in 600 km"], ["Trip log", "Morning · 41 min"], ["Trip log", "Evening · 44 min"]].map(([a, b]) => (
              <div key={a + b} className="flex justify-between border border-white/10 bg-white/5 px-2.5 py-2"><span className="text-mute">{a}</span><span className="font-mono">{b}</span></div>
            ))}
            <div className="text-[10px] text-mute">Sample trip records — demo data.</div>
          </div>
        )}
      </div>
      <TabBar tabs={["Route", "Students", "Logs"]} value={tab} onChange={setTab} />
    </Phone>
  );
}

export function Ch6() {
  const [delay, setDelay] = useState(false);
  const [sub, setSub] = useState(false);
  const [which, setWhich] = useState<"parent" | "driver">("parent");
  const [wide, setWide] = useState(() => window.innerWidth >= 768);
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 768);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const scale = usePhoneScale(wide ? 2 : 1);
  return (
    <Layer index={5} label="Chapter 6 — Connected parents and drivers">
      <Stage className="flex flex-col justify-end gap-3 md:flex-row md:items-center md:justify-between">
        <div className="fx-l md:max-w-[26%] md:self-start md:pt-4">
          <Title eyebrow="06 — Connected Apps" size="text-[clamp(40px,4.8vw,80px)]" sub={wide ? "One journey. Connected experiences — parents see what drivers and schools publish, in real time." : undefined}>
            Everything connected.
            <br />
            <span className="text-brand">Everyone informed.</span>
          </Title>
          <div className="pa mt-5 hidden flex-col items-start gap-2 md:flex">
            <button onClick={() => setDelay((d) => !d)} className={`btn-g ${delay ? "!border-brand !text-brand" : ""}`}>{delay ? "✓ Delay broadcast sent" : "Driver: broadcast 10-min delay"}</button>
            <button onClick={() => setSub((d) => !d)} className={`btn-g ${sub ? "!border-brand !text-brand" : ""}`}>{sub ? "✓ Substitute assigned" : "Admin: assign substitute driver"}</button>
          </div>
        </div>
        <div className="fx-r">
          {wide ? (
            <div className="flex items-start gap-4">
              <ParentApp scale={scale} delay={delay} sub={sub} />
              <DriverApp scale={scale} delay={delay} sub={sub} onDelay={() => setDelay(true)} />
            </div>
          ) : (
            <div className="pa flex flex-col items-center">
              <div className="mb-2 flex gap-2">
                {(["parent", "driver"] as const).map((w) => (
                  <button key={w} onClick={() => setWhich(w)} aria-pressed={which === w} className={`chip ${which === w ? "border-brand bg-brand text-ink" : "border-white/25 text-mute"}`}>{w} app</button>
                ))}
              </div>
              {which === "parent" ? <ParentApp scale={scale} delay={delay} sub={sub} /> : <DriverApp scale={scale} delay={delay} sub={sub} onDelay={() => setDelay(true)} />}
            </div>
          )}
        </div>
      </Stage>
    </Layer>
  );
}
