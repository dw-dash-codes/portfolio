import type { EmblemSpot } from "@/lib/boot";
import { createLoaderScene, type LoaderScene, type Size, type Voxel } from "./scene";

export type ToWorker =
  | { type: "start"; canvas: OffscreenCanvas; size: Size; shape: Voxel[]; still: boolean }
  | { type: "resize"; size: Size }
  | { type: "ready" }
  | { type: "leave"; spot: EmblemSpot | null };
export type FromWorker = "full" | "gone";

const post = (message: FromWorker) => self.postMessage(message);
let scene: LoaderScene | undefined;

self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if (data.type === "start") {
    const ctx = data.canvas.getContext("2d");
    if (!ctx) return post("full");
    const running = createLoaderScene(ctx, data.shape, data.still, {
      onFull: () => post("full"),
      onGone: () => post("gone"),
    });
    running.resize(data.size);
    scene = running;
    const tick = (now: number) => {
      running.frame(now);
      self.requestAnimationFrame(tick);
    };
    self.requestAnimationFrame(tick);
  } else if (data.type === "resize") scene?.resize(data.size);
  else if (data.type === "ready") scene?.ready();
  else scene?.leave(data.spot);
};
