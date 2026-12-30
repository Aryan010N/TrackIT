import { useRef } from "react";
import { Layer, Live, useFrame } from "../hooks";
import { Demo, LiveDot, Panel, PanelHead, Stage, Title, style } from "../atoms";

const ROUTE = "M22 178 C 70 176, 86 122, 134 118 S 200 140, 232 92 S 282 44, 304 26";

function MapPanel() {
  const path = useRef<SVGPathElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const bus = useRef<SVGGElement>(null);
  const len = useRef(0);
  useFrame((f) => {
    const p = path.current;
    if (!p) return;
    if (!len.current) len.current = p.getTotalLength();
    const t = Math.min(1, Math.max(0, (f.p - 0.125) / 0.125)) * 0.62 + 0.08;
    const pt = p.getPointAtLength(t * len.current);
    const nx = p.getPointAtLength(Math.min(len.current, t * len.current + 2));
    const ang = (Math.atan2(nx.y - pt.y, nx.x - pt.x) * 180) / Math.PI;
    bus.current?.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
    trail.current?.setAttribute("stroke-dasharray", `${(t * len.current).toFixed(1)} ${len.current.toFixed(1)}`);
  });
  return (
    <svg viewBox="0 0 330 200" className="block w-full" role="img" aria-label="Route map: the bus follows the highlighted route toward the next stop">
      <defs>
        <pattern id="g" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M22 0H0V22" fill="none" stroke="rgba(255,255,255,0.05)" />
        </pattern>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <rect width="330" height="200" fill="#0b0d0f" />
      <rect width="330" height="200" fill="url(#g)" />
      {/* minimal street network */}
      <g stroke="#23282c" strokeWidth="7" fill="none" strokeLinecap="round">
        <path d="M0 140 H330" />
        <path d="M80 0 V200" />
        <path d="M200 0 V200" />
        <path d="M0 60 L160 40 L330 70" />
      </g>
      <g stroke="#14171a" strokeWidth="1" fill="none">
        <path d="M0 140 H330" />
        <path d="M80 0 V200" />
        <path d="M200 0 V200" />
      </g>
      <rect x="236" y="130" width="50" height="40" fill="#10261a" opacity=".7" />
      <text x="244" y="153" fontSize="8" fill="#4ade80" opacity=".7" fontFamily="JetBrains Mono">PARK</text>
      <path d={ROUTE} fill="none" stroke="rgba(255,210,31,.25)" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
      <path ref={path} d={ROUTE} fill="none" stroke="transparent" />
      <path ref={trail} d={ROUTE} fill="none" stroke="#ffd21f" strokeWidth="4" strokeLinecap="round" filter="url(#glow)" opacity=".8" />
      <path d={ROUTE} fill="none" stroke="#ffd21f" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 0" opacity="0" />
      {[[22, 178, "Depot"], [134, 118, "Stop 3"], [232, 92, "Maple Residency"], [304, 26, "School"]].map(([x, y, l]) => (
        <g key={l as string}>
          <circle cx={x as number} cy={y as number} r="4.5" fill="#080a0c" stroke="#f5f5f2" strokeWidth="1.5" />
          <text x={(x as number) + 8} y={(y as number) - 7} fontSize="8" fill="#9a9fa3" fontFamily="JetBrains Mono">{l as string}</text>
        </g>
      ))}
      <g ref={bus}>
        <circle r="12" fill="#ffd21f" opacity=".22">
          <animate attributeName="r" values="6;16;6" dur="2s" repeatCount="indefinite" />
        </circle>
        <rect x="-8" y="-4.5" width="16" height="9" rx="2" fill="#ffd21f" stroke="#080a0c" strokeWidth="1" />
        <rect x="3" y="-3" width="4" height="6" fill="#080a0c" />
      </g>
    </svg>
  );
}

function Cell({ label, children, wide, mobileHide }: { label: string; children: React.ReactNode; wide?: boolean; mobileHide?: boolean }) {
  return (
    <div className={`border border-white/8 bg-black/25 px-3 py-2.5 ${wide ? "col-span-2" : ""} ${mobileHide ? "max-md:hidden" : ""}`}>
      <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-mute">{label}</div>
      <div className="mt-1 truncate font-mono text-[13px] font-medium text-bone">{children}</div>
    </div>
  );
}

export function Ch2() {
  return (
    <Layer index={1} label="Chapter 2 — Live tracking">
      <Stage className="flex flex-col justify-end gap-4 md:flex-row md:items-center md:justify-between">
        <div className="fx-l md:max-w-[34%]">
          <Title
            eyebrow="02 — Live Tracking"
            sub="Live GPS tracking, traffic-aware ETA and geofenced notifications keep parents and schools informed."
          >
            Your child’s journey.
            <br />
            <span className="text-brand">In real time.</span>
          </Title>
          <div className="mt-5 inline-flex items-center gap-2.5 border border-brand/40 bg-brand/8 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-brand">
            <LiveDot />
            GPS SYNC · EVERY 5–10 SECONDS WHILE MOVING
          </div>
        </div>

        <div className="fx-r flex w-full flex-col gap-3 md:w-[min(400px,32vw)] md:min-w-[340px]">
          <Panel className="hidden md:block">
            <PanelHead title="Route map · R-12" right={<Demo />} />
            <MapPanel />
          </Panel>
          <Panel className="rv" style={style({ "--at": 0.04, "--sp": 0.2 })}>
            <PanelHead
              title="Vehicle telemetry"
              right={
                <span className="flex items-center gap-2 font-mono text-[10px] text-ok">
                  <LiveDot color="#4ade80" /> LIVE
                </span>
              }
            />
            <div className="grid grid-cols-2 gap-px p-2.5">
              <Cell label="Live vehicle location" wide>
                <Live get={(f) => `${(18.5204 + f.p * 0.21).toFixed(4)}°N  ${(73.8567 + f.p * 0.33).toFixed(4)}°E`} />
              </Cell>
              <Cell label="Current route" >R-12 Greenfield N.</Cell>
              <Cell label="ETA · next stop">
                <span className="text-brand">
                  <Live get={(f) => `${String(Math.max(1, Math.round(11 - f.lp * 9))).padStart(2, "0")} min`} />
                </span>
              </Cell>
              <Cell label="Vehicle speed">
                <Live get={(f) => `${f.speedKmh.toFixed(0)} km/h`} />
              </Cell>
              <Cell label="Next stop">Maple Residency</Cell>
              <Cell label="Last GPS update" wide mobileHide>
                <Live get={(f) => `${(Math.floor(f.time) % 9) + 1} s ago · MH12 TK 2041`} />
              </Cell>
            </div>
          </Panel>
        </div>
      </Stage>
    </Layer>
  );
}
