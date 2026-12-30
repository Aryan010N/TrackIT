import { useMemo, useState } from "react";
import { Layer } from "../hooks";
import { Demo, Panel, PanelHead, Stage, Title, style } from "../atoms";

function Qr() {
  const cells = useMemo(() => {
    const n = 25;
    let seed = 1337;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const grid: boolean[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => rnd() > 0.52));
    const finder = (ox: number, oy: number) => {
      for (let y = -1; y <= 7; y++)
        for (let x = -1; x <= 7; x++) {
          const gx = ox + x;
          const gy = oy + y;
          if (gx < 0 || gy < 0 || gx >= n || gy >= n) continue;
          const edge = x === 0 || x === 6 || y === 0 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[gy][gx] = x >= 0 && x <= 6 && y >= 0 && y <= 6 && (edge || core);
        }
    };
    finder(0, 0);
    finder(n - 7, 0);
    finder(0, n - 7);
    return grid;
  }, []);
  return (
    <svg viewBox="0 0 25 25" className="h-[84px] w-[84px] shrink-0 bg-bone p-1" shapeRendering="crispEdges" role="img" aria-label="Demo UPI QR code">
      {cells.flatMap((row, y) => row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#080a0c" /> : null)))}
    </svg>
  );
}

export function Ch7() {
  const [reminded, setReminded] = useState(false);
  const [recon, setRecon] = useState(false);
  return (
    <Layer index={6} label="Chapter 7 — Smart operations and digital payments">
      <Stage className="flex flex-col justify-end gap-3 md:justify-between">
        <div className="fx md:max-w-[40%]">
          <Title eyebrow="07 — Operations & Payments" size="text-[clamp(40px,4.6vw,78px)]">
            Less paperwork.
            <br />
            <span className="text-brand">Smarter operations.</span>
          </Title>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="fx-l pa hidden w-[min(380px,30vw)] flex-col gap-3 md:flex">
            <Panel className="rv" style={style({ "--at": 0.05, "--sp": 0.15 })}>
              <PanelHead title="Route optimisation" right={<span className="chip text-ok">Traffic-aware</span>} />
              <ol className="space-y-1.5 p-3.5 text-[12px]">
                {[["1", "Greenfield N. Gate", "06:58"], ["2", "Maple Residency", "07:10"], ["3", "Lakeview Society", "skipped"], ["4", "Greenfield Public School", "07:34"]].map(([n, s, t]) => (
                  <li key={n} className="flex items-center gap-3">
                    <span className={`grid h-4 w-4 place-items-center font-mono text-[9px] font-bold ${t === "skipped" ? "border border-white/25 text-mute" : "bg-brand text-ink"}`}>{n}</span>
                    <span className={`flex-1 ${t === "skipped" ? "text-mute line-through" : "text-bone"}`}>{s}</span>
                    <span className={`font-mono text-[10px] ${t === "skipped" ? "text-brand" : "text-mute"}`}>{t}</span>
                  </li>
                ))}
              </ol>
              <div className="border-t border-white/8 px-3.5 py-2 text-[11px] text-bone/75">Absent-student stop skipping: Kabir S. is on leave — stop 3 skipped, ETA improved by 6 min.</div>
            </Panel>
            <Panel className="rv" style={style({ "--at": 0.25, "--sp": 0.15 })}>
              <PanelHead title="Digital trip management" right={<Demo />} />
              <div className="grid grid-cols-3 gap-px p-2.5">
                {[["Odometer", "48,274 km"], ["Fuel entry", "32 L"], ["Maintenance", "Brake · 600 km"]].map(([a, b]) => (
                  <div key={a} className="border border-white/8 bg-black/25 px-2.5 py-2">
                    <div className="font-mono text-[8px] uppercase tracking-wider text-mute">{a}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-bone">{b}</div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          <div className="fx-r pa flex w-full flex-col gap-3 md:w-[min(390px,31vw)] md:min-w-[320px]">
            <Panel className="rv" style={style({ "--at": 0.1, "--sp": 0.15 })}>
              <PanelHead title="Private operator · UPI payments" right={<Demo>Sample values</Demo>} />
              <div className="flex gap-3.5 p-3.5">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-mute">Transport Fee</div>
                  <div className="mt-1 flex items-center gap-2 text-[13px] font-semibold text-ok">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-ok text-[11px] text-ink">✓</span>
                    Payment Successful
                  </div>
                  <div className="font-display text-[46px] font-bold leading-none text-bone">₹1,500</div>
                  <div className="mt-1 font-mono text-[10px] text-mute">INV-0412 · Kumar Van Services · UPI</div>
                </div>
                <Qr />
              </div>
              <div className="border-t border-white/8 px-3.5 py-2">
                <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-mute">Transaction history</div>
                {[["05 Mar", "₹1,500", "Paid"], ["05 Feb", "₹1,500", "Paid"]].map(([d, a, s]) => (
                  <div key={d} className="flex justify-between py-0.5 font-mono text-[11px]"><span className="text-mute">{d}</span><span>{a}</span><span className="text-ok">{s}</span></div>
                ))}
              </div>
              <div className="flex gap-2 border-t border-white/8 p-3">
                <button onClick={() => setReminded(true)} className="btn-y flex-1 justify-center !px-3 !py-2.5 !text-[11px]">{reminded ? "✓ Reminder queued" : "Send payment reminder"}</button>
                <button onClick={() => setRecon((r) => !r)} aria-pressed={recon} className={`btn-g flex-1 justify-center !px-3 !py-2.5 !text-[11px] ${recon ? "!border-ok !text-ok" : ""}`}>{recon ? "✓ Ledger reconciled" : "Reconcile ledger"}</button>
              </div>
              {(reminded || recon) && (
                <div className="anim-in border-t border-white/8 px-3.5 py-2 font-mono text-[10px] text-mute">
                  {reminded && <div>→ Reminder scheduled for parents with pending dues (demo).</div>}
                  {recon && <div>→ 38 of 38 UPI payments matched to the operator ledger (demo).</div>}
                </div>
              )}
            </Panel>
            <p className="px-1 text-[10px] leading-relaxed text-mute">UPI collection and reminders are intended for private van/auto and independent operators. School-operated and school-contracted transport fees continue through regular school tuition fee arrangements.</p>
          </div>
        </div>
      </Stage>
    </Layer>
  );
}
