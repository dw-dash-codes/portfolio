import { RefObject } from "react";
import { useScroll, useTransform } from "framer-motion";
import { scrollToY } from "@/components/SmoothScroll";
import { useCinematic } from "./useMediaQuery";

/**
 * Scroll behaviour shared by every pinned scene: words fade in on arrival and
 * clear before the camera leaves. Returns no styles when scenes are not pinned.
 */
export function usePinned(ref: RefObject<HTMLElement>, fade = 0.16) {
  const cinematic = useCinematic();
  const { scrollYProgress: progress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const opacity = useTransform(progress, [0, fade, 1 - fade, 1], [0, 1, 1, 0]);
  const y = useTransform(progress, [0, fade, 1 - fade, 1], [60, 0, 0, -60]);
  const pointerEvents = useTransform(opacity, (o) => (o < 0.3 ? "none" : "auto"));

  /** Scrolls to a point in the scene, 0 at the start of the pin and 1 at its end. */
  const seek = (at: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + (el.offsetHeight - window.innerHeight) * at);
  };

  // Tabbing to a link in a faded scene brings that scene back into view.
  const onFocus = () => {
    if (!cinematic) return;
    // Wait out the browser's own scroll-into-view before correcting it.
    window.setTimeout(() => {
      if (opacity.get() < 0.95) seek(progress.get() > 0.5 ? 1 - fade - 0.02 : fade + 0.02);
    }, 80);
  };

  return {
    cinematic,
    progress,
    onFocus,
    fadeStyle: cinematic ? { opacity, pointerEvents } : undefined,
    slideStyle: cinematic ? { y } : undefined,
  };
}
