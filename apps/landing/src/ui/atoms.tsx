import type { CSSProperties, ReactNode } from "react";

/** Safe-area layout frame used by every chapter. */
export function Stage({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`absolute inset-0 px-5 pb-[58px] pt-[76px] md:px-[4.5vw] md:pb-[74px] md:pt-[88px] lg:pr-[min(150px,11vw)] ${className}`}>{children}</div>;
}

export function Panel({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`glass pa ${className}`} style={style}>
      {children}
    </div>
  );
}

export function PanelHead({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/8 px-3.5 py-2.5">
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone/80">{title}</span>
      {right}
    </div>
  );
}

export function Demo({ children = "Demo data" }: { children?: ReactNode }) {
  return <span className="chip border-white/25 text-mute">{children}</span>;
}

export function LiveDot({ color = "#FFD21F" }: { color?: string }) {
  return (
    <span className="relative inline-block h-2 w-2 align-middle">
      <span className="absolute inset-0 rounded-full" style={{ background: color, animation: "ping-ring 1.6s ease-out infinite" }} />
      <span className="absolute inset-0 rounded-full" style={{ background: color }} />
    </span>
  );
}

export function Title({ eyebrow, children, sub, className = "", size = "text-[clamp(44px,6.2vw,104px)]" }: { eyebrow: string; children: ReactNode; sub?: ReactNode; className?: string; size?: string }) {
  return (
    <div className={className}>
      <div className="eyebrow flex items-center gap-3">
        <span className="h-px w-8 bg-brand" />
        {eyebrow}
      </div>
      <h2 className={`display mt-4 ${size} text-bone`}>{children}</h2>
      {sub && <p className="mt-4 max-w-md text-[14px] leading-relaxed text-bone/72 md:text-[15px]">{sub}</p>}
    </div>
  );
}

export const style = (o: Record<string, string | number>) => o as CSSProperties;
