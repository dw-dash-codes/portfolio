import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useReducedMotion } from "@/hooks/useMediaQuery";
import { markWorldReady } from "@/lib/boot";
import type { World as WorldHandle } from "@/world/createWorld";

/**
 * Fixed 3D backdrop, kept alive across routes so shaders compile once.
 * three.js loads in its own chunk, after the page.
 */
export default function World() {
  const ref = useRef<HTMLCanvasElement>(null);
  const world = useRef<WorldHandle | null>(null);
  const still = useReducedMotion();
  const { pathname } = useLocation();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancelled = false;

    import("@/world/createWorld")
      .then(({ createWorld }) => {
        if (cancelled) return;
        const handle = createWorld(canvas, { still });
        world.current = handle;
        void handle.ready.then(() => markWorldReady(handle.locate));
      })
      .catch((error) => {
        // No WebGL: the page reads fine on its flat background.
        console.warn("3D backdrop unavailable:", error);
        markWorldReady();
      });

    return () => {
      cancelled = true;
      world.current?.dispose();
      world.current = null;
    };
  }, [still]);

  useEffect(() => {
    world.current?.refresh();
  }, [pathname]);

  return (
    <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />
  );
}
