import { createRandom } from "@/world/shapes";
import type { EmblemSpot } from "@/lib/boot";

/**
 * Everything the loading screen draws. It never touches the DOM, so it can run
 * in a worker, where building the 3D scene cannot make it stutter.
 */
export type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** x, y, tone. */
export type Voxel = [number, number, number];

export interface Size {
  width: number;
  height: number;
  ratio: number;
}

export interface LoaderScene {
  resize(size: Size): void;
  /** The page behind can draw, so progress may run to the end. */
  ready(): void;
  /** Open up. With a spot, the emblem travels there; without, it flies apart. */
  leave(spot: EmblemSpot | null): void;
  /** Draws one frame. */
  frame(now: number): void;
}

interface Events {
  onFull(): void;
  onGone(): void;
}

const INK = "#f2f2f0";
const LIME = "#d4ff3f";
const NIGHT = "#0c0c0c";
const MIN_TIME = 1250; // long enough to see the emblem form
export const MAX_TIME = 4500; // never hold the page longer than this for the 3D scene
const EXIT_TIME = 950;
const CELL = 0.126; // voxel size, in the emblem's own units

/** Digits on a 5x7 grid, one row per string. */
const DIGITS = [
  "01110 10001 10011 10101 11001 10001 01110",
  "00100 01100 00100 00100 00100 00100 01110",
  "01110 10001 00001 00010 00100 01000 11111",
  "11110 00001 00001 01110 00001 00001 11110",
  "00010 00110 01010 10010 11111 00010 00010",
  "11111 10000 11110 00001 00001 10001 01110",
  "00110 01000 10000 11110 10001 10001 01110",
  "11111 00001 00010 00100 01000 01000 01000",
  "01110 10001 10001 01110 10001 10001 01110",
  "01110 10001 10001 01111 00001 00010 01100",
].map((rows) => rows.split(" "));
const PERCENT = "11001 11001 00010 00100 01000 10011 10011".split(" ");

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Trace {
  points: [number, number][];
  length: number;
  delay: number;
}

/** Circuit lines like the ones on the towers: straight runs with one 45° bend. */
function makeTraces(w: number, h: number, random: () => number): Trace[] {
  const count = Math.round(Math.max(10, Math.min(26, w / 60)));
  return Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.2 + random() * 0.6) / count) * w;
    const bend = (random() > 0.5 ? 1 : -1) * (20 + random() * 50);
    const y = h * (0.25 + random() * 0.45);
    const down = random() > 0.5;
    const points: [number, number][] = [
      [x, down ? 0 : h],
      [x, y],
      [x + bend, y + (down ? 1 : -1) * Math.abs(bend)],
      [x + bend, down ? h * (0.7 + random() * 0.3) : h * random() * 0.3],
    ];
    let length = 0;
    for (let p = 1; p < points.length; p++)
      length += Math.hypot(points[p][0] - points[p - 1][0], points[p][1] - points[p - 1][1]);
    return { points, length, delay: random() * 0.4 };
  });
}

export function createLoaderScene(ctx: Context, shape: Voxel[], still: boolean, events: Events): LoaderScene {
  const random = createRandom(5);
  const voxels = shape.map(([x, y, tone]) => ({
    x,
    y,
    tone,
    angle: random() * Math.PI * 2,
    reach: 0.45 + random() * 0.5,
    delay: random() * 0.55,
    spin: (random() - 0.5) * 5,
  }));

  let w = 0;
  let h = 0;
  let ratio = 1;
  let traces: Trace[] = [];
  let start = 0;
  let last = 0;
  let shown = 0;
  let ready = false;
  let full = false;
  let leftAt = 0;
  let leaving = false;
  let gone = false;
  let spot: EmblemSpot | null = null;

  const drawTraces = (progress: number, now: number, alpha: number) => {
    ctx.lineWidth = 1.5;
    for (const trace of traces) {
      const grown = clamp((progress - trace.delay) / 0.6);
      if (!grown) continue;
      ctx.beginPath();
      trace.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.setLineDash([trace.length * grown, trace.length]);
      ctx.lineDashOffset = 0;
      ctx.strokeStyle = `rgba(212,255,63,${0.16 * alpha})`;
      ctx.stroke();
      if (still) continue;
      // One bright pulse running along each line.
      const run = trace.length * grown;
      ctx.setLineDash([46, trace.length + 46]);
      ctx.lineDashOffset = -(((now * 0.35 + trace.delay * 3000) % (run + 46)) - 46);
      ctx.strokeStyle = `rgba(212,255,63,${0.75 * alpha})`;
      ctx.stroke();
    }
    ctx.setLineDash([]);
  };

  const drawEmblem = (progress: number, exit: number) => {
    const unit = Math.min(w * 0.62, h * 0.52, 470) / 2.75;
    const home = { x: w / 2, y: h * 0.46, unit };
    const to = spot ?? home;
    const move = easeInOut(clamp(exit / 0.8));
    const cx = home.x + (to.x - home.x) * move;
    const cy = home.y + (to.y - home.y) * move;
    const u = home.unit + (to.unit - home.unit) * move;
    const size = CELL * u;
    const fade = 1 - clamp((exit - 0.7) / 0.3);
    if (fade <= 0) return;
    const far = Math.hypot(w, h) * 0.6;

    for (const v of voxels) {
      // Without a 3D emblem to join, the voxels fly apart again instead.
      const kept = spot ? 1 : 1 - clamp((exit - v.delay * 0.3) / 0.5) ** 2;
      const t = still ? 1 : easeOut(clamp((progress - v.delay) / 0.45)) * kept;
      if (!t) continue;
      const away = (1 - t) * v.reach * far;
      const x = cx + v.x * u + Math.cos(v.angle) * away;
      const y = cy - v.y * u + Math.sin(v.angle) * away;
      const s = size * (0.45 + 0.55 * t) * 0.92;
      const a = (1 - t) * v.spin;
      const cos = Math.cos(a) * ratio;
      const sin = Math.sin(a) * ratio;
      ctx.globalAlpha = fade * Math.min(1, t * 2);
      ctx.setTransform(cos, sin, -sin, cos, x * ratio, y * ratio);
      // A darker offset copy gives each one a side, like the cubes in the scene.
      ctx.fillStyle = v.tone ? "#7f9a1f" : "#8a8a85";
      ctx.fillRect(-s / 2 + s * 0.16, -s / 2 + s * 0.16, s, s);
      ctx.fillStyle = v.tone ? LIME : INK;
      ctx.fillRect(-s / 2, -s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  /** The percentage in small blocks, bottom right, over the progress line. */
  const drawProgress = (alpha: number) => {
    const pad = w < 768 ? 20 : 32;
    const width = Math.min(w - pad * 2, 1500);
    const left = (w - width) / 2;
    const bottom = h - 32;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(242,242,240,0.15)";
    ctx.fillRect(left, bottom - 2, width, 2);
    ctx.fillStyle = LIME;
    ctx.fillRect(left, bottom - 2, width * shown, 2);

    const cell = w < 768 ? 6 : 9;
    const glyphs = [...String(Math.round(shown * 100)).padStart(2, "0")].map((d) => DIGITS[Number(d)]);
    let x = left + width - (glyphs.length + 1) * cell * 6 + cell;
    const y = bottom - 18 - cell * 7;
    for (const rows of [...glyphs, PERCENT]) {
      ctx.fillStyle = rows === PERCENT ? LIME : INK;
      rows.forEach((row, r) => {
        for (let c = 0; c < 5; c++) if (row[c] === "1") ctx.fillRect(x + c * cell, y + r * cell, cell - 1, cell - 1);
      });
      x += cell * 6;
    }
    ctx.globalAlpha = 1;
  };

  /** The cover, cut into tiles that shrink away outwards from the emblem. */
  const drawCover = (exit: number, now: number) => {
    const tile = Math.max(44, Math.max(w, h) / 24);
    const far = Math.hypot(w, h) / 2;
    const order = createRandom(3);
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += tile)
      for (let x = 0; x < w; x += tile) {
        const mx = x + tile / 2;
        const my = y + tile / 2;
        const wait = (Math.hypot(mx - w / 2, my - h * 0.46) / far) * 0.5 + order() * 0.15;
        const open = clamp((exit - wait) / 0.35);
        if (open >= 1) continue;
        const s = tile * (1 - easeOut(open));
        ctx.fillStyle = NIGHT;
        // Overlap by a pixel until it moves, so no seams show.
        ctx.fillRect(mx - s / 2, my - s / 2, s + (open ? 0 : 1), s + (open ? 0 : 1));
        if (open) {
          ctx.strokeStyle = `rgba(212,255,63,${0.9 * (1 - open)})`;
          ctx.strokeRect(mx - s / 2, my - s / 2, s, s);
        }
      }
    if (exit < 0.3) drawTraces(1, now, 1 - exit / 0.3);
  };

  return {
    resize(size) {
      ({ width: w, height: h, ratio } = size);
      ctx.canvas.width = Math.round(w * ratio);
      ctx.canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      traces = makeTraces(w, h, createRandom(9));
    },
    ready() {
      ready = true;
    },
    leave(to) {
      spot = to;
      leaving = true;
    },
    frame(now) {
      if (gone) return;
      if (!start) start = last = now;
      const elapsed = now - start;
      const dt = Math.min(50, now - last);
      last = now;

      if (!leaving) {
        // Runs to 90% on time, and finishes once the scene can draw.
        const open = ready || elapsed > MAX_TIME;
        const goal = open ? clamp(elapsed / MIN_TIME) : Math.min(0.9, elapsed / MIN_TIME);
        shown += Math.max(0, goal - shown) * (1 - Math.exp(-dt / 90));
        if (goal === 1 && shown > 0.995) shown = 1;
        ctx.fillStyle = NIGHT;
        ctx.fillRect(0, 0, w, h);
        drawTraces(shown, now, 1);
        drawEmblem(shown, 0);
        drawProgress(1);
        if (shown === 1 && !full) {
          full = true;
          events.onFull();
        }
        return;
      }

      if (!leftAt) leftAt = now + 120;
      const exit = clamp((now - leftAt) / EXIT_TIME);
      ctx.clearRect(0, 0, w, h);
      if (exit >= 1 || still) {
        gone = true;
        events.onGone();
        return;
      }
      drawCover(exit, now);
      drawEmblem(1, exit);
      const text = 1 - clamp((now - leftAt + 120) / 200);
      if (text > 0) drawProgress(text);
    },
  };
}
