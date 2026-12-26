import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useReducedMotion } from "@/hooks/useMediaQuery";

function Word({ word, at, progress }: { word: string; at: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, at, [0.22, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

/** A statement that lights up word by word as it is scrolled through. */
export default function LitText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  const words = text.split(" ");

  return (
    <p ref={ref} className={className}>
      {still
        ? text
        : words.map((word, i) => (
            <Word
              key={i}
              word={word}
              at={[i / words.length, Math.min(1, (i + 3) / words.length)]}
              progress={scrollYProgress}
            />
          ))}
    </p>
  );
}
