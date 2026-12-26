import { useEffect, useRef } from "react";

const GLYPHS = "/\\<>[]{}=+*#01";

type Props = {
  text: string;
  /** Decode when scrolled into view, or when the parent link is hovered. */
  on?: "view" | "hover";
  className?: string;
};

export default function Scramble({ text, on = "view", className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;

    const play = () => {
      cancelAnimationFrame(frame);
      const start = performance.now();
      const duration = Math.min(900, 220 + text.length * 22);
      const tick = (now: number) => {
        const solved = Math.floor(((now - start) / duration) * text.length);
        el.textContent = [...text]
          .map((ch, i) =>
            i < solved || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
          )
          .join("");
        if (solved < text.length) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const reset = () => {
      cancelAnimationFrame(frame);
      el.textContent = text;
    };

    if (on === "hover") {
      const host = el.closest("a, button") ?? el;
      host.addEventListener("mouseenter", play);
      return () => {
        host.removeEventListener("mouseenter", play);
        reset();
      };
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        play();
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      reset();
    };
  }, [text, on]);

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true">
        {text}
      </span>
    </span>
  );
}
