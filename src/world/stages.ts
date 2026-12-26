import type { ShapeName } from "./shapes";

/**
 * Stages are read from the DOM. Any element with data-shape becomes a stop on
 * the camera path, in document order, so adding a project extends the flight.
 */
export interface Stage {
  el: HTMLElement;
  start: number;
  end: number;
  /** Shape when measured. While resting here the world follows el.dataset live. */
  shape: ShapeName;
  side: number; // -1 left, 0 centre, 1 right; data-side also takes a number
  dim: number; // canvas opacity while this stage is on screen
  scale: number;
  lift: number; // vertical offset, as a fraction of half the view height
}

export interface StageSample {
  index: number;
  next: number;
  /** 0..1 while holding on `index`. */
  hold: number;
  /** 0..1 while travelling from `index` to `next`. */
  travel: number;
}

const num = (value: string | undefined, fallback: number) => {
  const n = Number.parseFloat(value ?? "");
  return Number.isFinite(n) ? n : fallback;
};

export function readStages(viewport: number): Stage[] {
  const stages: Stage[] = [];
  // The last stage may be shorter than the screen; it still has to be reachable.
  const bottom = Math.max(0, document.documentElement.scrollHeight - viewport);
  let previousEnd = -1;
  document.querySelectorAll<HTMLElement>("[data-shape]").forEach((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const start = Math.max(previousEnd + 1, Math.min(top, bottom));
    const end = Math.max(start, top + el.offsetHeight - viewport);
    previousEnd = end;
    stages.push({
      el,
      start,
      end,
      shape: el.dataset.shape as ShapeName,
      side: el.dataset.side === "left" ? -1 : el.dataset.side === "right" ? 1 : num(el.dataset.side, 0),
      dim: num(el.dataset.dim, 1),
      scale: num(el.dataset.scale, 1),
      lift: num(el.dataset.lift, 0),
    });
  });
  return stages;
}

export function sampleStages(stages: Stage[], scroll: number): StageSample {
  const last = stages.length - 1;
  for (let i = 0; i <= last; i++) {
    const { start, end } = stages[i];
    if (scroll <= end || i === last) {
      const span = end - start;
      const hold = span > 0 ? Math.min(1, Math.max(0, (scroll - start) / span)) : 0;
      return { index: i, next: i, hold, travel: 0 };
    }
    const nextStart = stages[i + 1].start;
    if (scroll < nextStart) {
      return { index: i, next: i + 1, hold: 1, travel: (scroll - end) / (nextStart - end) };
    }
  }
  return { index: 0, next: 0, hold: 0, travel: 0 };
}
