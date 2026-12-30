import { store } from "../../store";
import { Layer, openModal } from "../hooks";
import { Stage } from "../atoms";

export function Ch1() {
  return (
    <Layer index={0} label="Chapter 1 — The journey begins">
      <Stage className="flex flex-col justify-end">
        <div className="fx flex flex-col gap-6 md:gap-8">
          <div className="eyebrow flex items-center gap-3">
            <span className="h-px w-8 bg-brand" />
            TRACKIT · School Transport Safety, Tracking &amp; Operations
          </div>
          <h1 className="display text-[clamp(56px,9.4vw,170px)] text-bone">
            <span className="sr-only">TRACKIT — </span>
            Every Ride.
            <br />
            <span className="text-brand">Accounted For.</span>
          </h1>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-[460px]">
              <p className="text-[15px] leading-relaxed text-bone/80 md:text-[17px]">School transportation deserves more than a phone call and a location pin.</p>
              <p className="mt-2 font-mono text-[11px] uppercase leading-relaxed tracking-[0.16em] text-mute">Smarter school transport. Safer journeys. Complete visibility.</p>
              <div className="pa mt-5 flex gap-2 md:mt-6 md:gap-3 [&>button]:max-md:!px-3.5 [&>button]:max-md:!py-3 [&>button]:max-md:!text-[11px]">
                <button className="btn-y" onClick={() => store.scrollToChapter(1)}>
                  Explore the Journey
                  <span aria-hidden>↓</span>
                </button>
                <button className="btn-g" onClick={() => store.scrollToChapter(3)}>
                  Discover TRACKIT
                </button>
              </div>
            </div>
            <div className="hidden text-right font-mono text-[10px] uppercase leading-[1.9] tracking-[0.18em] text-mute md:block">
              <div>
                Parents <span className="text-brand">·</span> Schools <span className="text-brand">·</span> Drivers
              </div>
              <div>Live GPS · RFID/BLE boarding · Geofencing</div>
              <div className="text-bone/50">Demo environment — sample data only</div>
              <button className="pa mt-1 text-brand underline-offset-4 hover:underline" onClick={() => openModal("start")}>
                Request a walkthrough →
              </button>
            </div>
          </div>
        </div>
      </Stage>
    </Layer>
  );
}
