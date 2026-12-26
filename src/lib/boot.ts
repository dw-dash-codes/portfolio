import { useSyncExternalStore } from "react";

/**
 * Start-up handshake: the 3D backdrop says when it can draw, the loader waits
 * for that, and the first screen waits for the loader before it animates in.
 */
/** Screen position of the 3D emblem, and the pixels one of its units covers. */
export interface EmblemSpot {
  x: number;
  y: number;
  unit: number;
}
type Locate = () => EmblemSpot;

let resolveWorld: (locate?: Locate) => void = () => {};
/** Resolves with a way to find the emblem, or with nothing if there is no 3D. */
export const worldReady = new Promise<Locate | undefined>((resolve) => {
  resolveWorld = resolve;
});
export const markWorldReady = (locate?: Locate) => resolveWorld(locate);

let revealed = false;
const listeners = new Set<() => void>();

export function revealPage() {
  revealed = true;
  listeners.forEach((notify) => notify());
}

/** False only while the loader covers the page. */
export const useRevealed = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => revealed,
    () => false
  );
