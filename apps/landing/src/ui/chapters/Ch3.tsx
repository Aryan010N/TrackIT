import { useState } from "react";
import { Layer, Live } from "../hooks";
import { Demo, LiveDot, Panel, PanelHead, Stage, Title, style } from "../atoms";

const STEPS = [
  ["Student tag detected", "RFID / BLE tag A-1042 read at door", 0.3],
  ["Boarding event recorded", "Timestamp + stop + vehicle logged", 0.42],
  ["Attendance synchronised", "Transport attendance record updated", 0.54],
  ["Parent notification delivered", "Push notification sent", 0.66],
] as const;

function PhoneNote({ kind }: { kind: "board" | "alight" }) {
  const b = kind === "board";
  return (
    <div key={kind} className="anim-in flex gap-3 rounded-[18px] border border-white/10 bg-[#1b1f22]/95 p-3.5 shadow-2xl">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-brand text-ink">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 17V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10M4 12h16" />
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.14em] text-mute">
          <span>TRACKIT</span>
          <span>now</span>
        </div>
        <div className="mt-0.5 text-[13px] font-bold tracking-wide text-bone">{b ? "BOARDING VERIFIED" : "ARRIVAL VERIFIED"}</div>
        <div className="mt-0.5 text-[12px] leading-snug text-bone/75">{b ? "Your child has boarded the school bus." : "Your child has reached the assigned stop."}</div>
        <div className="mt-1.5 font-mono text-[9px] text-mute">{b ? "07:12 · Maple Residency · RFID/BLE" : "14:48 · Maple Residency · RFID/BLE"}</div>
      </div>
    </div>
  );
}

export function Ch3() {
  const [tab, setTab] = useState<"board" | "alight">("board");
  return (
    <Layer index={2} label="Chapter 3 — Verified boarding">
      <Stage className="flex flex-col justify-end gap-4 md:flex-row md:items-center md:justify-between">
        <div className="fx-l md:max-w-[33%]">
          <Title eyebrow="03 — Verified Boarding" sub="Automated boarding and alighting events create a reliable transport attendance record.">
            Not just tracked.
            <br />
            <span className="text-brand">Verified.</span>
          </Title>
          <ol className="mt-5 hidden space-y-2 md:block">
            {STEPS.map(([t, d, at], i) => (
              <li key={t} className="lit flex items-start gap-3 border-l border-white/10 pl-3" style={style({ "--at": at - 0.06, "--sp": 0.1 })}>
                <span className="font-mono text-[10px] text-brand">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="block text-[13px] font-semibold text-bone">{t}</span>
                  <span className="block text-[11px] text-mute">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="fx-r flex w-full flex-col gap-3 md:w-[min(360px,30vw)] md:min-w-[300px]">
          <Panel className="rv" style={style({ "--at": 0.04, "--sp": 0.15 })}>
            <PanelHead title="RFID / BLE scan" right={<Demo />} />
            <div className="flex items-center gap-4 p-3.5">
              <div className="relative grid h-14 w-14 shrink-0 place-items-center">
                <span className="absolute inset-0 rounded-full border border-brand" style={{ animation: "ping-ring 1.8s ease-out infinite" }} />
                <span className="absolute inset-2 rounded-full border border-brand/60" style={{ animation: "ping-ring 1.8s ease-out .6s infinite" }} />
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-ink">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                    <path d="M5 12a7 7 0 0 1 14 0M8 12a4 4 0 0 1 8 0M12 12v.01" />
                  </svg>
                </span>
              </div>
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-mute">Student tag</div>
                <div className="font-mono text-[14px] text-bone">A-1042 · Aarav K.</div>
                <div className="mt-1 hidden text-[11px] text-mute md:block">Face-match is an optional capability, not required for verification.</div>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-white/8 px-3.5 py-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-mute">Route 12 attendance</span>
              <span className="font-mono text-[15px] text-brand">
                <Live get={(f) => `${14 + Math.round(f.sample.kid * 4)} / 24`} /> <span className="text-[10px] text-mute">boarded</span>
              </span>
            </div>
          </Panel>

          <Panel className="rv" style={style({ "--at": 0.5, "--sp": 0.12 })}>
            <div className="flex items-center justify-between border-b border-white/8 px-3.5 py-2">
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-bone/80">
                <LiveDot /> Parent phone
              </span>
              <div className="flex border border-white/15 font-mono text-[10px] uppercase">
                {(["board", "alight"] as const).map((k) => (
                  <button key={k} onClick={() => setTab(k)} className={`px-2.5 py-1.5 tracking-wider ${tab === k ? "bg-brand text-ink" : "text-mute hover:text-bone"}`} aria-pressed={tab === k}>
                    {k === "board" ? "Boarding" : "Alighting"}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-3">
              <PhoneNote kind={tab} />
            </div>
          </Panel>
        </div>
      </Stage>
    </Layer>
  );
}
