import { store } from "../../store";
import { Layer, openModal } from "../hooks";
import { Panel, PanelHead, Stage, style } from "../atoms";

const STATUS = [
  ["Trip completed", "R-12 · 41 min · 18 students"],
  ["Arrival recorded", "07:41 · Greenfield Public School"],
  ["Attendance synchronised", "18 / 24 · RFID/BLE"],
  ["Parents notified", "18 arrival alerts delivered"],
];
const RECAP: [string, number][] = [
  ["Live tracking", 1],
  ["Verified boarding", 2],
  ["Control centre", 3],
  ["Compliance", 4],
  ["Parent & driver apps", 5],
  ["Operations & UPI", 6],
];
const FOOT: [string, () => void][] = [
  ["Product", () => store.scrollToChapter(3)],
  ["Features", () => store.scrollToChapter(1)],
  ["Schools", () => store.scrollToChapter(4)],
  ["Parents", () => store.scrollToChapter(5)],
  ["Drivers", () => store.scrollToChapter(5)],
  ["Contact", () => openModal("start")],
];

export function Ch8() {
  return (
    <Layer index={7} label="Chapter 8 — The arrival">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-ink via-ink/80 to-transparent rv" style={style({ "--at": 0.35, "--sp": 0.5 })} />
      <Stage className="flex flex-col justify-end gap-4 md:justify-between">
        <div className="fx flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:pt-2">
          <div className="md:max-w-[60%]">
            <div className="eyebrow flex items-center gap-3">
              <span className="h-px w-8 bg-brand" />
              08 — The Arrival
            </div>
            <h2 className="display mt-4 text-[clamp(48px,7.4vw,132px)] text-bone">
              Every Ride.
              <br />
              <span className="text-brand">Accounted For.</span>
            </h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-bone/80 md:text-[16px]">Making school transportation safer, smarter and more transparent.</p>
            <div className="pa mt-5 flex flex-wrap gap-3">
              <button className="btn-y" onClick={() => openModal("start")}>Get Started</button>
              <button className="btn-g" onClick={() => store.scrollToChapter(3)}>Explore the Platform</button>
            </div>
          </div>
          <Panel className="rv hidden w-[min(340px,28vw)] md:block" style={style({ "--at": 0.03, "--sp": 0.12 })}>
            <PanelHead title="Final transport status" right={<span className="chip text-ok">Completed</span>} />
            <ul className="p-3.5">
              {STATUS.map(([t, d], i) => (
                <li key={t} className="rv-x flex items-start gap-3 border-b border-white/5 py-2 last:border-0" style={style({ "--at": 0.1 + i * 0.1, "--sp": 0.08 })}>
                  <span className="mt-0.5 grid h-4 w-4 place-items-center rounded-full bg-ok text-[10px] font-bold text-ink">✓</span>
                  <span>
                    <span className="block text-[13px] font-semibold text-bone">{t}</span>
                    <span className="block font-mono text-[10px] text-mute">{d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-white/8 px-3.5 py-2 font-mono text-[9px] uppercase tracking-wider text-mute">Sample trip · demo data</div>
          </Panel>
        </div>

        <footer className="rv pa" style={style({ "--at": 0.55, "--sp": 0.25 })}>
          <div className="mb-4 flex flex-wrap gap-2">
            {RECAP.map(([l, c]) => (
              <button key={l} onClick={() => store.scrollToChapter(c)} className="chip border-white/20 text-bone/70 hover:border-brand hover:text-brand">
                {l}
              </button>
            ))}
          </div>
          <div className="hair" />
          <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="display text-4xl tracking-wide text-bone">
                TRACK<span className="text-brand">IT</span>
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-mute">Safer journeys. Smarter schools.</div>
            </div>
            <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
              {FOOT.map(([l, fn]) => (
                <button key={l} onClick={fn} className="font-mono text-[11px] uppercase tracking-[0.16em] text-bone/75 hover:text-brand">
                  {l}
                </button>
              ))}
            </nav>
            <div className="font-mono text-[9px] uppercase tracking-wider text-mute md:text-right">© 2026 TRACKIT · Prototype experience<br />All data shown is sample data</div>
          </div>
        </footer>
      </Stage>
    </Layer>
  );
}
