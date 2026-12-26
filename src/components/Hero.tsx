import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { profile } from "@/data/content";
import { useRevealed } from "@/lib/boot";
import { useCinematic, useMediaQuery } from "@/hooks/useMediaQuery";

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const revealed = useRevealed();
  const enter = (delay: number, y = 24) => ({
    initial: { opacity: 0, y },
    animate: revealed ? { opacity: 1, y: 0 } : { opacity: 0, y },
    transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] },
  });
  const cinematic = useCinematic();
  // Wide screens put the emblem beside the words; phones keep it above them.
  const wide = useMediaQuery("(min-width: 1024px)");
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const opacity = useTransform(scrollYProgress, [0.1, 0.75], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 0.75], [0, 120]);
  const pointerEvents = useTransform(opacity, (o) => (o < 0.05 ? "none" : "auto"));

  return (
    <section
      id="top"
      ref={ref}
      data-shape="dw"
      data-side={wide ? 1.3 : 0}
      data-lift={wide ? 0.06 : 0.34}
      data-scale={wide ? 1.6 : 1.15}
      className="relative"
      style={cinematic ? { height: "165vh" } : undefined}
    >
      <motion.div
        style={cinematic ? { opacity, y, pointerEvents } : undefined}
        className="relative flex min-h-[100svh] flex-col justify-end px-5 pb-10 pt-[46svh] md:px-8 lg:sticky lg:top-0 lg:min-h-screen lg:pb-8 lg:pt-24"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-base via-base/70 to-transparent lg:inset-y-0 lg:right-auto lg:h-full lg:w-3/5 lg:bg-gradient-to-r lg:from-base/95 lg:via-base/65"
        />
        <div className="relative mx-auto flex w-full max-w-[1500px] flex-1 flex-col justify-end lg:justify-center">
          <h1 className="display text-ink">
            <motion.span {...enter(0, 50)} className="block text-[20vw] sm:text-[17vw] lg:text-[min(11vw,25vh)]">
              Full Stack{" "}
            </motion.span>
            <motion.span
              {...enter(0.1, 50)}
              className="block text-[20vw] text-accent sm:text-[17vw] lg:text-[min(11vw,25vh)]"
            >
              Developer
            </motion.span>
          </h1>

          <motion.p
            {...enter(0.22)}
            className="mt-6 max-w-xl text-[16px] lg:max-w-[44vw] xl:max-w-xl leading-relaxed text-ink/90 lg:text-lg lg:leading-relaxed"
          >
            {profile.tagline}
          </motion.p>

          <motion.div {...enter(0.32)} className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#work"
              className="rounded-full bg-accent px-7 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-[#0c0c0c] transition-transform hover:-translate-y-0.5"
            >
              View Work ↓
            </a>
            <a
              href={profile.github}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-ink/40 px-7 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-ink transition-colors hover:border-accent hover:text-accent"
            >
              GitHub
            </a>
          </motion.div>
        </div>

        <motion.div
          {...enter(0.42)}
          className="relative mx-auto mt-8 flex w-full max-w-[1500px] flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.18em] text-ink md:text-xs"
        >
          <span>{profile.location}</span>
          <span aria-hidden="true" className="hidden h-1 w-1 rotate-45 bg-accent lg:block" />
          <span className="hidden lg:block">{profile.role2}</span>
          <span aria-hidden="true" className="hidden h-px flex-1 bg-ink/30 lg:block" />
          <span aria-hidden="true" className="hidden items-center gap-3 text-accent lg:flex">
            Scroll to explore
            <span className="scroll-cue relative h-7 w-0.5 overflow-hidden bg-ink/25" />
          </span>
          <span aria-hidden="true" className="hidden h-px flex-1 bg-ink/30 lg:block" />
          <span className="flex items-center gap-3">
            <span className="h-2 w-2 animate-blink rounded-full bg-accent" />
            Available for work
          </span>
        </motion.div>
      </motion.div>
    </section>
  );
}
