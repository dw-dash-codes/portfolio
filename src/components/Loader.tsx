import { useEffect, useRef, useState } from "react";
import { profile } from "@/data/content";
import { revealPage, worldReady, type EmblemSpot } from "@/lib/boot";
import type { FromWorker, ToWorker } from "@/loader/loader.worker";
import LoaderWorker from "@/loader/loader.worker?worker&inline";
import { createLoaderScene, MAX_TIME, type Size, type Voxel } from "@/loader/scene";
import { DW_STROKES, raster } from "@/world/shapes";

interface Player {
  resize(size: Size): void;
  ready(): void;
  leave(spot: EmblemSpot | null): void;
  stop(): void;
}

/** Runs the scene in a worker where the browser can, and on the page otherwise. */
function play(canvas: HTMLCanvasElement, size: Size, still: boolean, on: (event: FromWorker) => void): Player {
  const shape = raster(DW_STROKES, 3.5, 1).map(([x, y, , tone]): Voxel => [x, y, tone]);

  if (typeof canvas.transferControlToOffscreen === "function" && typeof Worker === "function") {
    const worker = new LoaderWorker();
    const send = (message: ToWorker, transfer: Transferable[] = []) => worker.postMessage(message, transfer);
    worker.onmessage = (e: MessageEvent<FromWorker>) => on(e.data);
    // Never let a failed animation keep the page covered.
    worker.onerror = () => on("gone");
    const offscreen = canvas.transferControlToOffscreen();
    send({ type: "start", canvas: offscreen, size, shape, still }, [offscreen]);
    return {
      resize: (next) => send({ type: "resize", size: next }),
      ready: () => send({ type: "ready" }),
      leave: (spot) => send({ type: "leave", spot }),
      stop: () => worker.terminate(),
    };
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    on("gone");
    return { resize() {}, ready() {}, leave() {}, stop() {} };
  }
  const scene = createLoaderScene(ctx, shape, still, { onFull: () => on("full"), onGone: () => on("gone") });
  scene.resize(size);
  let frame = requestAnimationFrame(function tick(now) {
    scene.frame(now);
    frame = requestAnimationFrame(tick);
  });
  return { ...scene, stop: () => cancelAnimationFrame(frame) };
}

/**
 * The emblem assembles from loose voxels while the 3D scene loads. Then the
 * cover breaks up tile by tile and the emblem travels to its place in the hero.
 */
export default function Loader() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"loading" | "leaving" | "gone">("loading");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = (): Size => ({
      width: window.innerWidth,
      height: window.innerHeight,
      ratio: Math.min(2, window.devicePixelRatio || 1),
    });
    // Made here, not in JSX: a canvas can be handed to a worker only once.
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 h-full w-full";
    host.appendChild(canvas);

    let locate: (() => EmblemSpot) | undefined;
    let reveal = 0;
    const finish = () => {
      window.clearTimeout(guard);
      revealPage();
      setPhase("gone");
    };
    const guard = window.setTimeout(finish, MAX_TIME + 4000);

    const player = play(canvas, measure(), still, (event) => {
      if (event === "gone") return finish();
      const atHero = window.location.pathname === "/" && window.scrollY < 40;
      setPhase("leaving");
      player.leave(atHero && locate ? locate() : null);
      reveal = window.setTimeout(revealPage, still ? 0 : 340);
    });
    const onResize = () => player.resize(measure());
    window.addEventListener("resize", onResize);
    let stopped = false;
    worldReady.then((find) => {
      if (stopped) return;
      locate = find;
      player.ready();
    });

    return () => {
      stopped = true;
      window.clearTimeout(guard);
      window.clearTimeout(reveal);
      window.removeEventListener("resize", onResize);
      player.stop();
      canvas.remove();
    };
  }, []);

  if (phase === "gone") return null;
  return (
    <div data-loader className={`fixed inset-0 z-[90] ${phase === "leaving" ? "pointer-events-none" : "bg-base"}`}>
      <span role="status" className="sr-only">
        Loading
      </span>
      <div ref={hostRef} aria-hidden="true" />
      <p
        aria-hidden="true"
        className={`absolute inset-x-5 bottom-[50px] mx-auto max-w-[1500px] font-mono text-[11px] uppercase leading-relaxed tracking-[0.18em] text-ink transition-opacity duration-200 md:inset-x-8 md:text-xs ${
          phase === "leaving" ? "opacity-0" : ""
        }`}
      >
        {profile.name}
        <span className="block text-muted">Developer &amp; designer</span>
      </p>
    </div>
  );
}
