/**
 * Voxel shapes. Every generator returns `count` points as [x, y, z, tone],
 * where tone 0 is the light ink colour and tone 1 is the lime accent.
 * All shapes fit in roughly -1.6..1.6 so stages can scale them uniformly.
 */
export type ShapeName =
  | "dw"
  | "burst"
  | "code"
  | "curve"
  | "ring"
  | "helix"
  | "merge"
  | "chai"
  | "slabs"
  | "stairs"
  | "laptop"
  | "house"
  | "nodes"
  | "doc"
  | "pin";

type Point = [number, number, number, number];

export function createRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fits a point list to exactly `count` entries, shuffled so morphs swarm. */
function fit(points: Point[], count: number, seed: number): Float32Array {
  const random = createRandom(seed);
  const list = points.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const p = list[i % list.length];
    // Most spare voxels hide inside the form; a few drift around it as debris.
    const spare = i >= list.length;
    const spread = !spare ? 0 : i % 9 === 0 ? 1.3 : 0.03;
    out[i * 4] = p[0] + (random() - 0.5) * spread;
    out[i * 4 + 1] = p[1] + (random() - 0.5) * spread;
    out[i * 4 + 2] = p[2] + (random() - 0.5) * spread * 1.6;
    out[i * 4 + 3] = p[3];
  }
  return out;
}

interface Stroke {
  d: string;
  width: number;
  tone: number;
}

/** Rasterises SVG strokes (100x100 viewBox) into a voxel grid. */
export function raster(strokes: Stroke[], step: number, layers: number): Point[] {
  const size = 200;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const points: Point[] = [];
  if (!ctx) return [[0, 0, 0, 1]];

  for (const stroke of strokes) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.setTransform(size / 100, 0, 0, size / 100, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = stroke.width;
    ctx.stroke(new Path2D(stroke.d));
    const data = ctx.getImageData(0, 0, size, size).data;
    for (let y = step / 2; y < 100; y += step) {
      for (let x = step / 2; x < 100; x += step) {
        const px = Math.floor((x / 100) * size);
        const py = Math.floor((y / 100) * size);
        if (data[(py * size + px) * 4 + 3] < 128) continue;
        for (let l = 0; l < layers; l++) {
          points.push([
            ((x - 50) / 100) * 3.6,
            ((50 - y) / 100) * 3.6,
            (l - (layers - 1) / 2) * 0.115,
            stroke.tone,
          ]);
        }
      }
    }
  }
  return points;
}

// The same two strokes as the favicon, so the emblem is the real logo.
export const DW_STROKES: Stroke[] = [
  { d: "M17 32H31C41 32 49 40 49 50C49 60 41 68 31 68H17V32Z", width: 10, tone: 0 },
  { d: "M57 32L64 68L71 45L78 68L85 32", width: 8.5, tone: 1 },
];
const dw = () => raster(DW_STROKES, 2.6, 3);

const code = () =>
  raster(
    [
      { d: "M32 28L12 50L32 72", width: 9, tone: 0 },
      { d: "M58 22L42 78", width: 9, tone: 1 },
      { d: "M68 28L88 50L68 72", width: 9, tone: 0 },
    ],
    2.6,
    3
  );

// The pen-tool icon: an arch, its tangent handles and anchor points.
const curve = () =>
  raster(
    [
      { d: "M14 76C14 44 30 28 50 28C70 28 86 44 86 76", width: 6, tone: 1 },
      { d: "M14 28H86", width: 2.4, tone: 0 },
      { d: "M14 28h0.01M86 28h0.01", width: 10, tone: 0 },
      { d: "M46 24H54V32H46Z", width: 6, tone: 0 },
      { d: "M10 74H18V82H10ZM82 74H90V82H82Z", width: 5, tone: 0 },
    ],
    2.4,
    3
  );

// A branch leaving main and merging back.
const merge = () =>
  raster(
    [
      { d: "M8 66H92", width: 4.5, tone: 0 },
      { d: "M22 66C36 66 32 32 46 32H58C72 32 68 66 80 66", width: 5.5, tone: 1 },
      { d: "M10 66h0.01M90 66h0.01", width: 13, tone: 0 },
      { d: "M46 32h0.01M60 32h0.01M80 66h0.01", width: 14, tone: 1 },
    ],
    2.8,
    3
  );

/** Flat icons drawn as SVG strokes. */
const ICONS = {
  house: [
    { d: "M14 50L50 20L86 50", width: 8, tone: 1 },
    { d: "M26 52V82H74V52", width: 7, tone: 0 },
    { d: "M50 82V66", width: 12, tone: 1 },
  ],
  nodes: [
    { d: "M50 22L20 74H80Z", width: 4.5, tone: 0 },
    { d: "M50 22h0.01M20 74h0.01M80 74h0.01", width: 21, tone: 1 },
  ],
  doc: [
    { d: "M26 12H60L76 28V88H26ZM60 12V28H76", width: 5.5, tone: 0 },
    { d: "M38 44H64M38 57H64M38 70H54", width: 5.5, tone: 1 },
  ],
  pin: [
    { d: "M50 88C34 66 26 54 26 40A24 24 0 0 1 74 40C74 54 66 66 50 88Z", width: 8, tone: 1 },
    { d: "M50 40h0.01", width: 17, tone: 0 },
  ],
} satisfies Record<string, Stroke[]>;

const icon = (name: keyof typeof ICONS) => raster(ICONS[name], 2.7, 3);

function laptop(): Point[] {
  const points: Point[] = [];
  const s = 0.118;
  for (let x = 0; x < 23; x++)
    for (let y = 0; y < 15; y++) {
      const frame = x === 0 || y === 0 || x === 22 || y === 14;
      const content = (y > 9 && y < 12 && x > 2 && x < 12) || (y > 2 && y < 8 && x > 13 && x < 20);
      if (frame || content || (x + y) % 2 === 0)
        points.push([(x - 11) * s, y * s - 0.55, -y * s * 0.22, frame ? 0 : 1]);
    }
  for (let x = 0; x < 27; x++)
    for (let z = 0; z < 12; z++) points.push([(x - 13) * s, -0.68, z * s, z === 11 ? 1 : 0]);
  return points;
}

function burst(count: number): Point[] {
  const random = createRandom(11);
  return Array.from({ length: count }, () => {
    const a = random() * Math.PI * 2;
    const y = random() * 2 - 1;
    const r = 1.1 + random() * 0.8;
    const s = Math.sqrt(1 - y * y);
    return [Math.cos(a) * s * r * 1.5, y * r * 0.75, Math.sin(a) * s * r, random() > 0.6 ? 1 : 0];
  });
}

function ring(count: number): Point[] {
  const random = createRandom(23);
  return Array.from({ length: count }, (_, i) => {
    const a = random() * Math.PI * 2;
    const outer = i % 3 === 0;
    const r = (outer ? 1.95 : 1.6) + (random() - 0.5) * 0.16;
    return [Math.cos(a) * r, Math.sin(a) * r * 0.78, (random() - 0.5) * 0.4, outer ? 0 : 1];
  });
}

function helix(count: number): Point[] {
  const random = createRandom(37);
  return Array.from({ length: count }, (_, i) => {
    const t = random();
    const strand = i % 2;
    const a = t * Math.PI * 5 + strand * Math.PI;
    const j = () => (random() - 0.5) * 0.14;
    return [(t - 0.5) * 4.6, Math.sin(a) * 1.25 + j(), Math.cos(a) * 0.9 + j(), strand];
  });
}

function chai(): Point[] {
  const points: Point[] = [];
  const s = 0.118;
  // Cup wall, slightly tapered, with a lime band.
  for (let row = 0; row < 11; row++) {
    const y = -0.95 + row * s;
    const r = 0.56 + row * 0.022;
    const n = Math.round((Math.PI * 2 * r) / s);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      points.push([Math.cos(a) * r, y, Math.sin(a) * r, row === 7 || row === 8 ? 1 : 0]);
    }
  }
  // Surface of the tea.
  for (let x = -0.6; x <= 0.6; x += s)
    for (let z = -0.6; z <= 0.6; z += s)
      if (x * x + z * z < 0.42) points.push([x, 0.08, z, 1]);
  // Handle.
  for (let i = 0; i <= 15; i++) {
    const a = -Math.PI / 2 + (i / 15) * Math.PI;
    for (const z of [-s / 2, s / 2])
      points.push([0.7 + Math.cos(a) * 0.4, -0.35 + Math.sin(a) * 0.38, z, 0]);
  }
  // Saucer.
  for (let r = 0.35; r <= 1.15; r += s) {
    const n = Math.round((Math.PI * 2 * r) / s);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      points.push([Math.cos(a) * r, -1.1 + (r > 0.95 ? 0.07 : 0), Math.sin(a) * r, r > 1.0 ? 1 : 0]);
    }
  }
  // Steam.
  for (let w = -1; w <= 1; w++)
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      points.push([w * 0.3 + Math.sin(t * 5 + w) * 0.13, 0.42 + t * 1.15, Math.cos(t * 4 + w) * 0.08, 1]);
    }
  return points;
}

function slabs(): Point[] {
  const points: Point[] = [];
  const s = 0.17;
  for (let layer = 0; layer < 5; layer++)
    for (let x = 0; x < 14; x++)
      for (let z = 0; z < 14; z++) {
        const edge = x === 0 || z === 0 || x === 13 || z === 13;
        points.push([(x - 6.5) * s, (layer - 2) * 0.52, (z - 6.5) * s, edge ? 1 : 0]);
      }
  return points;
}

function stairs(): Point[] {
  const points: Point[] = [];
  const s = 0.16;
  for (let step = 0; step < 3; step++)
    for (let x = 0; x < 6; x++)
      for (let z = 0; z < 8; z++)
        for (let y = 0; y <= step * 4 + 2; y++) {
          const top = y === step * 4 + 2;
          const shell = top || x === 0 || x === 5 || z === 0 || z === 7;
          if (shell) points.push([((step - 1) * 6 + x - 2.5) * s, (y - 5) * s, (z - 3.5) * s, top ? 1 : 0]);
        }
  return points;
}

/** Turns a form to a three-quarter view so its depth reads. */
function turn(points: Point[], yaw: number, pitch: number): Point[] {
  const [cy, sy, cx, sx] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return points.map(([x, y, z, tone]) => {
    const x1 = x * cy + z * sy;
    const z1 = z * cy - x * sy;
    return [x1, y * cx - z1 * sx, y * sx + z1 * cx, tone];
  });
}

export function buildShape(name: ShapeName, count: number): Float32Array {
  if (name in ICONS) return fit(icon(name as keyof typeof ICONS), count, 7);
  const forms: Partial<Record<ShapeName, () => Point[]>> = {
    dw,
    code,
    curve,
    merge,
    chai: () => turn(chai(), 0, 0.3),
    slabs: () => turn(slabs(), Math.PI / 4, 0.5),
    stairs: () => turn(stairs(), -0.5, 0.35),
    burst: () => burst(count),
    ring: () => ring(count),
    helix: () => helix(count),
    laptop: () => turn(laptop(), -0.35, 0.3),
  };
  return fit((forms[name] ?? dw)(), count, 7);
}
