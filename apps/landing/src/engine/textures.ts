import * as THREE from "three";
import { mulberry32 } from "./common";

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

export function canvasTexture(w: number, h: number, draw: Draw, opts: { repeat?: boolean; srgb?: boolean; aniso?: number } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = opts.aniso ?? 8;
  t.needsUpdate = true;
  return t;
}

/** Asphalt with edge lines + double-yellow centre. u across (10.4 m), v along (20 m). */
export function roadTexture() {
  return canvasTexture(
    512,
    1024,
    (ctx, w, h) => {
      const rnd = mulberry32(7);
      ctx.fillStyle = "#2a2d30";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) {
        const v = 30 + rnd() * 40;
        ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},${0.25 + rnd() * 0.35})`;
        ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.6);
      }
      // tyre tracks
      for (const cx of [0.27, 0.73]) {
        const g = ctx.createLinearGradient((cx - 0.12) * w, 0, (cx + 0.12) * w, 0);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.5, "rgba(0,0,0,0.22)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect((cx - 0.12) * w, 0, 0.24 * w, h);
      }
      // patches + cracks
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = "rgba(20,22,24,0.35)";
        ctx.fillRect(rnd() * w * 0.8, rnd() * h, 40 + rnd() * 90, 30 + rnd() * 90);
      }
      ctx.strokeStyle = "rgba(10,10,12,0.5)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        let x = rnd() * w,
          y = rnd() * h;
        ctx.moveTo(x, y);
        for (let k = 0; k < 6; k++) {
          x += (rnd() - 0.5) * 40;
          y += rnd() * 40;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      const ppm = w / 10.4;
      const edge = (xm: number, wm: number, col: string) => {
        ctx.fillStyle = col;
        ctx.fillRect(xm * ppm - (wm * ppm) / 2, 0, wm * ppm, h);
      };
      // white edge lines (0.5 m in from each edge)
      edge(0.55, 0.14, "rgba(235,235,228,0.92)");
      edge(10.4 - 0.55, 0.14, "rgba(235,235,228,0.92)");
      // double yellow centre
      edge(5.2 - 0.14, 0.11, "#ffd21f");
      edge(5.2 + 0.14, 0.11, "#ffd21f");
      // wear on lines
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = "rgba(42,45,48,0.55)";
        ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 4);
      }
    },
    { repeat: true },
  );
}

export function grassTexture() {
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const rnd = mulberry32(21);
      ctx.fillStyle = "#1c2420";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const g = 28 + rnd() * 36;
        ctx.fillStyle = `rgba(${g * 0.7},${g + 8},${g * 0.6},${0.3 + rnd() * 0.4})`;
        ctx.fillRect(rnd() * w, rnd() * h, 1.5, 1.5 + rnd() * 3);
      }
    },
    { repeat: true },
  );
}

export function kerbTexture() {
  return canvasTexture(
    64,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = "#e9e9e4";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#101214";
      ctx.fillRect(0, h / 2, w, h / 2);
    },
    { repeat: true },
  );
}

export function paverTexture() {
  return canvasTexture(
    128,
    128,
    (ctx, w, h) => {
      const rnd = mulberry32(5);
      ctx.fillStyle = "#4a4d50";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const v = 70 + rnd() * 24;
          ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
          ctx.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
        }
    },
    { repeat: true },
  );
}

/** Window grid used both as colour and emissive map for buildings. */
export function facadeTextures() {
  const rnd = mulberry32(77);
  const colour = canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#555a5e";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2500; i++) {
        const v = 70 + rnd() * 40;
        ctx.fillStyle = `rgba(${v},${v},${v + 3},0.25)`;
        ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = "#14191d";
          ctx.fillRect(c * 64 + 14, r * 64 + 12, 36, 40);
          ctx.fillStyle = "#3d4247";
          ctx.fillRect(c * 64 + 12, r * 64 + 52, 40, 4);
        }
    },
    { repeat: true },
  );
  const rnd2 = mulberry32(99);
  const emissive = canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++) {
          if (rnd2() < 0.42) {
            ctx.fillStyle = rnd2() < 0.7 ? "#ffcf6a" : "#cfe4ff";
            ctx.fillRect(c * 64 + 14, r * 64 + 12, 36, 40);
          }
        }
    },
    { repeat: true },
  );
  return { colour, emissive };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Transparent text decal (for the bus body). */
export function decalTexture(text: string, color: string, w = 1024, h = 160, font = "800 118px 'Big Shoulders Display', Impact, 'Arial Narrow', sans-serif", spacing = 10) {
  return canvasTexture(w, h, (ctx) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    (ctx as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
    ctx.fillText(text, w / 2, h / 2 + 6);
  });
}

export function busSignTexture() {
  return canvasTexture(1024, 160, (ctx, w, h) => {
    ctx.fillStyle = "#0b0c0d";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffcb1a";
    ctx.font = "800 128px 'Big Shoulders Display', Impact, 'Arial Narrow', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    (ctx as unknown as { letterSpacing: string }).letterSpacing = "8px";
    ctx.fillText("SCHOOL BUS", w / 2, h / 2 + 8);
  });
}

export function plateTexture(text: string) {
  return canvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = "#f2f2ee";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = "#111";
    ctx.font = "700 52px 'JetBrains Mono', 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2 + 3);
  });
}

export interface SignSpec {
  title: string;
  sub?: string;
  bg: string;
  fg: string;
  arrow?: "right" | "up" | "left";
}

export function signTexture(s: SignSpec) {
  return canvasTexture(768, 384, (ctx, w, h) => {
    ctx.fillStyle = s.bg;
    roundRect(ctx, 6, 6, w - 12, h - 12, 22);
    ctx.fill();
    ctx.strokeStyle = s.fg;
    ctx.lineWidth = 8;
    roundRect(ctx, 22, 22, w - 44, h - 44, 14);
    ctx.stroke();
    ctx.fillStyle = s.fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 96px 'Big Shoulders Display', Impact, 'Arial Narrow', sans-serif";
    ctx.fillText(s.title, w / 2, s.sub ? h * 0.36 : h * 0.45);
    if (s.sub) {
      ctx.font = "600 44px 'Inter', Arial, sans-serif";
      ctx.fillText(s.sub, w / 2, h * 0.62);
    }
    if (s.arrow) {
      ctx.save();
      ctx.translate(w / 2, h * 0.82);
      ctx.rotate(s.arrow === "right" ? 0 : s.arrow === "up" ? -Math.PI / 2 : Math.PI);
      ctx.fillRect(-60, -6, 100, 12);
      ctx.beginPath();
      ctx.moveTo(40, -24);
      ctx.lineTo(74, 0);
      ctx.lineTo(40, 24);
      ctx.fill();
      ctx.restore();
    }
  });
}

export function warningSignTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#111";
    roundRect(ctx, -86, -86, 172, 172, 14);
    ctx.fill();
    ctx.fillStyle = "#ffd21f";
    roundRect(ctx, -78, -78, 156, 156, 10);
    ctx.fill();
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = "#111";
    // two kids
    for (const dx of [-26, 18]) {
      ctx.beginPath();
      ctx.arc(dx, -42, 12, 0, 7);
      ctx.fill();
      ctx.fillRect(dx - 12, -26, 24, 48);
      ctx.fillRect(dx - 12, 20, 9, 34);
      ctx.fillRect(dx + 3, 20, 9, 34);
    }
  });
}

export function schoolBoardTexture() {
  return canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0b0d0f";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#ffd21f";
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = "#ffd21f";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 108px 'Big Shoulders Display', Impact, 'Arial Narrow', sans-serif";
    (ctx as unknown as { letterSpacing: string }).letterSpacing = "6px";
    ctx.fillText("GREENFIELD PUBLIC SCHOOL", w / 2, h * 0.43);
    ctx.fillStyle = "#f5f5f2";
    ctx.font = "600 38px 'Inter', Arial, sans-serif";
    (ctx as unknown as { letterSpacing: string }).letterSpacing = "10px";
    ctx.fillText("DEMO CAMPUS · TRACKIT-CONNECTED", w / 2, h * 0.76);
  });
}

export function stopMarkTexture() {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#ffd21f";
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = "#ffd21f";
    ctx.font = "800 120px 'Big Shoulders Display', Impact, 'Arial Narrow', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SCHOOL", w / 2, h * 0.32);
    ctx.fillText("BUS STOP", w / 2, h * 0.7);
  });
}

export function softDotTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

export function blobShadowTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(0,0,0,0.9)");
    g.addColorStop(0.6, "rgba(0,0,0,0.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}
