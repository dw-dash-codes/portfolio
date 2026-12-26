import { ReactNode, useRef } from "react";
import { motion, useTransform } from "framer-motion";
import { usePinned } from "@/hooks/usePinned";
import type { ShapeName } from "@/world/shapes";
import Scramble from "./Scramble";

type Props = {
  shape: ShapeName;
  scale?: number;
  /** Which side the words sit on. The 3D form takes the other. */
  text: "left" | "right";
  index: number;
  total: number;
  label: string;
  anchor?: string;
  media?: ReactNode;
  children: ReactNode;
  /** Scroll length on desktop, in viewport heights. */
  length?: number;
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A pinned scene: the words fade in once the camera arrives, hold, then clear
 * so the flight to the next stop is unobstructed. On small screens and with
 * reduced motion it is an ordinary section.
 */
export default function Chapter({
  shape,
  scale = 1.1,
  text,
  index,
  total,
  label,
  anchor,
  media,
  children,
  length = 2.1,
}: Props) {
  const ref = useRef<HTMLElement>(null);
  const { cinematic, progress, onFocus, fadeStyle, slideStyle } = usePinned(ref);
  const mediaX = useTransform(progress, [0, 0.25], [text === "left" ? 140 : -140, 0]);
  const mediaTurn = useTransform(
    progress,
    [0, 0.25, 0.8, 1],
    text === "left" ? [-46, -12, -5, 24] : [46, 12, 5, -24]
  );

  const words = (
    <div className={`relative ${text === "right" ? "lg:order-2 lg:justify-self-end" : ""}`}>{children}</div>
  );
  const counter = (
    <p className="flex items-baseline gap-4">
      <span className="font-mono text-[11px] uppercase tracking-widest text-muted">
        &gt; <Scramble text={label} />
      </span>
      <span className="display text-4xl text-ink lg:text-5xl">
        <span className="text-accent">{pad(index + 1)}</span> / {pad(total)}
      </span>
    </p>
  );

  return (
    <section
      ref={ref}
      data-shape={shape}
      data-side={text === "left" ? "right" : "left"}
      data-scale={scale}
      data-dim={cinematic ? 1 : 0.4}
      onFocus={onFocus}
      className="relative"
      style={cinematic ? { height: `${length * 100}vh` } : undefined}
    >
      {/* Links to a chapter land mid-hold, where the words are fully visible. */}
      <span id={anchor} aria-hidden="true" className="absolute top-0 lg:top-[26%]" />
      <motion.div
        style={fadeStyle}
        className={`flex flex-col justify-center overflow-hidden px-5 md:px-8 ${
          cinematic ? "sticky top-0 h-screen" : "relative py-16 lg:min-h-screen lg:py-28"
        }`}
      >
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 w-3/5 from-base/90 via-base/60 to-transparent ${cinematic ? "" : "hidden"} ${
            text === "left" ? "left-0 bg-gradient-to-r" : "right-0 bg-gradient-to-l"
          }`}
        />
        <motion.div
          style={slideStyle}
          className="relative mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16 lg:pr-10 lg:pt-10"
        >
          {words}
          {media ? (
            <motion.div
              className={text === "right" ? "lg:order-1" : ""}
              style={cinematic ? { x: mediaX, rotateY: mediaTurn, transformPerspective: 1100 } : undefined}
            >
              {media}
            </motion.div>
          ) : (
            <span className="hidden lg:block" />
          )}
        </motion.div>
        <div
          className={`relative mx-auto mt-8 w-full max-w-7xl lg:absolute lg:inset-x-8 lg:bottom-8 lg:mt-0 lg:flex ${
            text === "left" ? "lg:justify-end lg:pr-20" : "lg:justify-start"
          }`}
        >
          {counter}
        </div>
      </motion.div>
    </section>
  );
}
