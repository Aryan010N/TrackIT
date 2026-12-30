import { useMemo, useState } from "react";
import { Layer } from "../hooks";
import { Demo, LiveDot, Panel, Stage, Title } from "../atoms";

const VENDORS = ["School Fleet", "SafeWheels", "Pioneer Tours"] as const;
const VCOL: Record<string, string> = { "School Fleet": "#ffd21f", SafeWheels: "#7fc8ff", "Pioneer Tours": "#ff8a1f" };

interface Row {
  no: string;
  driver: string;
  route: string;
  vendor: (typeof VENDORS)[number];
  status: "On route" | "At stop" | "Delayed" | "Completed";
  pax: number;
  upd: string;
  x: number;
  y: number;
}
const ROWS: Row[] = [
  { no: "MH12 TK 2041", driver: "Suresh Patil", route: "R-12 Greenfield N.", vendor: "School Fleet", status: "On route", pax: 18, upd: "4 s", x: 150, y: 96 },
  { no: "MH12 TK 2057", driver: "Anil Deshmukh", route: "R-07 Riverside", vendor: "School Fleet", status: "At stop", pax: 22, upd: "7 s", x: 70, y: 60 },
  { no: "MH14 SW 8810", driver: "Imran Shaikh", route: "R-21 Hill View", vendor: "SafeWheels", status: "Delayed", pax: 15, upd: "9 s", x: 235, y: 62 },
  { no: "MH14 SW 8822", driver: "Rakesh Yadav", route: "R-18 Lake Road", vendor: "SafeWheels", status: "On route", pax: 27, upd: "3 s", x: 215, y: 150 },
  { no: "MH12 PT 3305", driver: "Vikram Joshi", route: "R-03 Old Town", vendor: "Pioneer Tours", status: "On route", pax: 24, upd: "5 s", x: 95, y: 150 },
  { no: "MH12 PT 3318", driver: "Mohan Gaikwad", route: "R-09 Station Rd", vendor: "Pioneer Tours", status: "Completed", pax: 0, upd: "2 min", x: 270, y: 120 },
];
const STATUS_COL: Record<Row["status"], string> = { "On route": "#4ade80", "At stop": "#ffd21f", Delayed: "#f04444", Completed: "#9a9fa3" };

const KPIS = [
  ["Total vehicles", "48"],
  ["Active trips", "31"],
  ["Vehicles delayed", "3"],
  ["Completed trips", "14"],
  ["Students onboard", "1,126"],
] as const;

const TABS = ["Digital attendance", "Incident records", "Parent notifications", "Route management"] as const;

function TabBody({ tab }: { tab: (typeof TABS)[number] }) {
  if (tab === "Digital attendance")
    return (
      <div className="space-y-2">
        {[["R-12", 18, 24], ["R-07", 22, 26], ["R-21", 15, 21]].map(([r, a, b]) => (
          <div key={r as string} className="flex items-center gap-3 font-mono text-[10px]">
            <span className="w-9 text-mute">{r}</span>
            <span className="h-1.5 flex-1 bg-white/10">
              <span className="block h-full bg-brand" style={{ width: `${((a as number) / (b as number)) * 100}%` }} />
            </span>
            <span className="w-16 text-right text-bone">{a}/{b} · RFID</span>
          </div>
        ))}
      </div>
    );
  if (tab === "Incident records")
    return (
      <div className="space-y-1.5 text-[11px]">
        {[["INC-0412", "Minor delay · road works", "Resolved", "#4ade80"], ["INC-0415", "Breakdown · tyre puncture", "Open", "#f04444"], ["INC-0419", "SOS test · drill", "Closed", "#9a9fa3"]].map(([id, t, s, c]) => (
          <div key={id} className="flex items-center justify-between gap-2 border-b border-white/5 pb-1.5">
            <span className="font-mono text-mute">{id}</span>
            <span className="flex-1 truncate text-bone/85">{t}</span>
            <span className="chip" style={{ color: c }}>{s}</span>
          </div>
        ))}
      </div>
    );
  if (tab === "Parent notifications")
    return (
      <div className="grid grid-cols-3 gap-2 text-center">
        {[["1,126", "Boarding alerts"], ["1,098", "Arrival alerts"], ["12", "Delay broadcasts"]].map(([n, l]) => (
          <div key={l} className="border border-white/8 bg-black/25 py-2">
            <div className="font-mono text-base text-brand">{n}</div>
            <div className="font-mono text-[9px] uppercase tracking-wider text-mute">{l}</div>
          </div>
        ))}
      </div>
    );
  return (
    <div className="space-y-1.5 text-[11px]">
      {[["1", "Greenfield North Gate", "06:58"], ["2", "Maple Residency", "07:10"], ["3", "Lakeview Society", "07:22"], ["4", "Greenfield Public School", "07:41"]].map(([n, s, t]) => (
        <div key={n} className="flex items-center gap-3">
          <span className="grid h-4 w-4 place-items-center bg-brand font-mono text-[9px] font-bold text-ink">{n}</span>
          <span className="flex-1 text-bone/85">{s}</span>
          <span className="font-mono text-mute">{t}</span>
        </div>
      ))}
    </div>
  );
}

export function Ch4() {
  const [vendor, setVendor] = useState<string>("All");
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);
  const rows = useMemo(() => ROWS.filter((r) => vendor === "All" || r.vendor === vendor), [vendor]);
  return (
    <Layer index={3} label="Chapter 4 — One control centre">
      <Stage className="flex flex-col justify-end gap-3 md:flex-row md:items-center md:justify-between">
        <div className="fx-l md:self-start md:pt-2 md:max-w-[28%]">
          <Title eyebrow="04 — One Control Centre" sub="Manage school-owned vehicles and multiple transport vendors from a unified dashboard.">
            Every vehicle.
            <br />
            <span className="text-brand">One control room.</span>
          </Title>
        </div>

        <Panel className="fx-r w-full md:w-[min(900px,62vw)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <LiveDot />
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone">Live Fleet Overview</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="scroll-thin flex gap-1 overflow-x-auto">
                {["All", ...VENDORS].map((v) => (
                  <button key={v} onClick={() => setVendor(v)} aria-pressed={vendor === v} className={`chip whitespace-nowrap ${vendor === v ? "border-brand bg-brand text-ink" : "border-white/20 text-mute hover:text-bone"}`}>
                    {v}
                  </button>
                ))}
              </div>
              <Demo />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-px border-b border-white/8 bg-white/5">
            {KPIS.map(([l, v], i) => (
              <div key={l} className="bg-[#0c0e10]/90 px-2.5 py-2 md:px-3.5 md:py-3">
                <div className="truncate font-mono text-[8px] uppercase tracking-[0.1em] text-mute md:text-[9px] md:tracking-[0.16em]">{l}</div>
                <div className={`mt-0.5 font-display text-[22px] font-bold leading-none md:text-[34px] ${i === 2 ? "text-sos" : i === 4 ? "text-brand" : "text-bone"}`}>{v}</div>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-[minmax(0,0.78fr)_minmax(0,1.5fr)]">
            <div className="hidden border-r border-white/8 md:block">
              <div className="px-3 pt-2 font-mono text-[9px] uppercase tracking-[0.18em] text-mute">Multi-vendor fleet map</div>
              <svg viewBox="0 0 300 200" className="block w-full" role="img" aria-label="Fleet map with vehicles from several vendors">
                <rect width="300" height="200" fill="#0b0d0f" />
                <g stroke="#1f2428" strokeWidth="6" fill="none" strokeLinecap="round">
                  <path d="M0 96 H300" /><path d="M70 0 V200" /><path d="M235 0 V200" /><path d="M0 150 H300" /><path d="M0 40 L150 60 L300 30" />
                </g>
                <g stroke="rgba(255,210,31,.35)" strokeWidth="1.5" fill="none" strokeDasharray="3 4">
                  <path d="M20 170 C 60 150, 90 100, 150 96 S 230 70, 280 30" />
                </g>
                <circle cx="280" cy="30" r="6" fill="#080a0c" stroke="#f5f5f2" strokeWidth="2" />
                <text x="232" y="24" fontSize="8" fill="#9a9fa3" fontFamily="JetBrains Mono">SCHOOL</text>
                {rows.map((r) => (
                  <g key={r.no} transform={`translate(${r.x} ${r.y})`}>
                    {r.status === "Delayed" && <circle r="10" fill="none" stroke="#f04444" strokeWidth="1"><animate attributeName="r" values="5;14;5" dur="1.8s" repeatCount="indefinite" /></circle>}
                    <rect x="-7" y="-4" width="14" height="8" rx="1.5" fill={VCOL[r.vendor]} stroke="#080a0c" strokeWidth="1.2" />
                    <rect x="2.5" y="-2.5" width="3.5" height="5" fill="#080a0c" />
                  </g>
                ))}
              </svg>
              <div className="flex flex-wrap gap-x-3 gap-y-1 px-3 pb-2.5">
                {VENDORS.map((v) => (
                  <span key={v} className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-mute">
                    <span className="h-2 w-2" style={{ background: VCOL[v] }} />
                    {v}
                  </span>
                ))}
              </div>
            </div>

            <div className="overflow-hidden">
              <table className="w-full text-left text-[10px] md:text-[11px]">
                <thead>
                  <tr className="border-b border-white/8 font-mono text-[8px] uppercase tracking-[0.12em] text-mute md:text-[9px]">
                    <th className="px-2.5 py-2 font-medium">Vehicle</th>
                    <th className="hidden px-1.5 font-medium xl:table-cell">Driver</th>
                    <th className="hidden px-1.5 font-medium md:table-cell">Route</th>
                    <th className="hidden px-1.5 font-medium lg:table-cell">Vendor</th>
                    <th className="px-1.5 font-medium">Status</th>
                    <th className="px-1.5 font-medium">Pax</th>
                    <th className="px-1.5 font-medium">Update</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.no} className={`border-b border-white/5 ${i > 3 ? "hidden md:table-row" : ""} ${i > 2 ? "max-md:hidden" : ""}`}>
                      <td className="whitespace-nowrap px-2.5 py-1.5 font-mono text-bone">{r.no}</td>
                      <td className="hidden px-1.5 text-bone/80 xl:table-cell">{r.driver}</td>
                      <td className="hidden whitespace-nowrap px-1.5 text-bone/80 md:table-cell">{r.route}</td>
                      <td className="hidden px-1.5 lg:table-cell">
                        <span className="mr-1.5 inline-block h-1.5 w-1.5" style={{ background: VCOL[r.vendor] }} />
                        <span className="text-bone/80">{r.vendor}</span>
                      </td>
                      <td className="px-1.5">
                        <span className="chip !px-1.5" style={{ color: STATUS_COL[r.status] }}>{r.status === "Delayed" ? "Delayed +8m" : r.status}</span>
                      </td>
                      <td className="px-1.5 font-mono text-bone">{r.pax}</td>
                      <td className="px-1.5 font-mono text-mute">{r.upd}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length === 0 && <div className="p-4 text-xs text-mute">No vehicles for this vendor.</div>}
            </div>
          </div>

          <div className="hidden border-t border-white/8 md:block">
            <div className="flex border-b border-white/8">
              {TABS.map((t) => (
                <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={`flex-1 border-b-2 px-2 py-2 font-mono text-[9px] uppercase tracking-[0.14em] ${tab === t ? "border-brand text-brand" : "border-transparent text-mute hover:text-bone"}`}>
                  {t}
                </button>
              ))}
            </div>
            <div className="min-h-[92px] p-3.5">
              <TabBody tab={tab} />
            </div>
          </div>
        </Panel>
      </Stage>
    </Layer>
  );
}
