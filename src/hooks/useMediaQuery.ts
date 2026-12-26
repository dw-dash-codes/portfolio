import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => false // Prerendered pages use the plain, unpinned layout.
  );
}

/** Pinned, scroll-driven chapters need room and permission to move. */
export const useCinematic = () =>
  useMediaQuery(
    "(min-width: 1024px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)"
  );

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
