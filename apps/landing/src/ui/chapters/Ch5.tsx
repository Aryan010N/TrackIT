import { useState } from "react";
import { Layer } from "../hooks";
import { Demo, Panel, PanelHead, Stage, Title, style } from "../atoms";

type Status = "Valid" | "Expiring Soon" | "Expired";
const COL: Record<Status, string> = { Valid: "#4ade80", "Expiring Soon": "#ffd21f", Expired: "#f04444" };

const DRIVER: [string, Status, string][] = [
  ["Driving Licence", "Valid", "Valid till 14 Mar 2028"],
  ["Background verification", "Valid", "Completed 02 Jan 2025"],
];
const VEHICLE: [string, Status, string][] = [
  ["Registration Certificate", "Valid", "Valid till 2034"],
  ["Fitness Certificate", "Valid", "Valid till 09 Sep 2026"],
  ["Permit", "Valid", "Valid till 30 Jun 2027"],
  ["PUC", "Expiring Soon", "Expires in 12 days"],
  ["Insurance", "Expired", "Expired 3 days ago"],
];

function Doc({ item }: { item: [string, Status, string] }) {
  const [name, st, note] = item;
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-2 border-b border-white/5 py-1.5 text-left md:py-2">
        <span className="flex items-center gap-2.5">
          <span className={`relative h-2 w-2 rounded-full ${st === "Expiring Soon" ? "anim-warn" : ""}`} style={{ background: COL[st] }} />
          <span className="text-[12px] text-bone">{name}</span>
        </span>
        <span className="chip" style={{ color: COL[st] }}>{st}</span>
      </button>
      {open && <div className="anim-in pb-2 pl-[18px] font-mono text-[10px] text-mute">{note} · sample record</div>}
    </li>
  );
}

function Meter({ label, value, good = true }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="border border-white/8 bg-black/25 px-3 py-2">
      <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-mute">{label}</div>
      <div className={`mt-0.5 font-display text-[28px] font-bold leading-none ${good ? "text-bone" : "text-brand"}`}>{value}</div>
    </div>
  );
}

export function Ch5() {
  return (
    <Layer index={4} label="Chapter 5 — Safety and compliance">
      <Stage className="flex flex-col justify-end gap-3 md:flex-row md:items-center md:justify-between">
        <div className="fx-l md:max-w-[30%]">
          <Title eyebrow="05 — Safety & Compliance" sub="Track driver credentials, vehicle documents, incidents and vendor performance from one place.">
            Safety begins
            <br />
            <span className="text-brand">before the journey.</span>
          </Title>
          <div className="rv mt-5 hidden md:block" style={style({ "--at": 0.35, "--sp": 0.2 })}>
            <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-mute">
              Vendor performance · SafeWheels <Demo />
            </div>
            <div className="grid max-w-[360px] grid-cols-2 gap-2">
              <Meter label="On-time arrival rate" value="94.2%" />
              <Meter label="Missed stops" value="2" />
              <Meter label="Compliance gaps" value="2" good={false} />
              <Meter label="Incident records" value="3" />
            </div>
          </div>
        </div>

        <div className="fx-r pa flex w-full flex-col gap-3 md:w-[min(380px,29vw)] md:min-w-[310px]">
          <Panel className="rv" style={style({ "--at": 0.05, "--sp": 0.18 })}>
            <PanelHead title="Driver verification" right={<span className="chip text-brand">Suresh Patil</span>} />
            <ul className="px-3.5 py-1">{DRIVER.map((d) => <Doc key={d[0]} item={d} />)}</ul>
          </Panel>
          <Panel className="rv" style={style({ "--at": 0.2, "--sp": 0.18 })}>
            <PanelHead title="Vehicle verification" right={<span className="chip text-brand">MH12 TK 2041</span>} />
            <ul className="px-3.5 py-1">{VEHICLE.map((d) => <Doc key={d[0]} item={d} />)}</ul>
            <div className="flex items-center gap-2 border-t border-yellow-500/30 bg-brand/8 px-3.5 py-2 font-mono text-[10px] text-brand">
              <span className="anim-warn grid h-4 w-4 place-items-center rounded-full bg-brand text-[10px] font-bold text-ink">!</span>
              2 documents need attention before the next trip
            </div>
          </Panel>
          <p className="px-1 text-[10px] leading-relaxed text-mute">Sample records. TRACKIT helps track documents and expiry dates; it does not issue certificates or guarantee legal compliance.</p>
        </div>
      </Stage>
    </Layer>
  );
}
