import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { projects, type Project } from "@/data/content";
import { useRevealed } from "@/lib/boot";
import { useCinematic } from "@/hooks/useMediaQuery";
import Chapter from "@/components/Chapter";
import LitText from "@/components/LitText";
import Navbar from "@/components/Navbar";
import OptimizedImage from "@/components/OptimizedImage";
import Reveal from "@/components/Reveal";
import Scramble from "@/components/Scramble";
import { scrollToTop } from "@/components/SmoothScroll";

const pad = (n: number) => String(n).padStart(2, "0");

function Label({ children }: { children: string }) {
  return (
    <h2 className="font-mono text-xs uppercase tracking-[0.25em] text-accent">
      <Scramble text={children} />
    </h2>
  );
}

function BackToWork({ slug, className = "" }: { slug: string; className?: string }) {
  return (
    <Link
      to={`/#work-${slug}`}
      // Above the headings: their tall glyph boxes overlap what sits next to them and would take the click.
      className={`group relative z-10 inline-flex items-center gap-2 rounded-full border border-ink/40 bg-base/70 px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-ink transition-colors hover:border-accent hover:bg-accent hover:text-[#0c0c0c] ${className}`}
    >
      <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">
        ←
      </span>
      Back to work
    </Link>
  );
}

function Intro({ project }: { project: Project }) {
  const revealed = useRevealed();
  const ref = useRef<HTMLElement>(null);
  const cinematic = useCinematic();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const opacity = useTransform(scrollYProgress, [0.45, 1], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 0.85], [0, 110]);
  const pointerEvents = useTransform(opacity, (o) => (o < 0.05 ? "none" : "auto"));

  const links = [
    { label: "Live Preview", href: project.liveUrl, primary: true },
    { label: "GitHub Repo", href: project.repoUrl },
    { label: "API Docs", href: project.apiDocsUrl },
    { label: "LinkedIn Post", href: project.linkedinPostUrl },
    { label: "Video Demo", href: project.videoUrl },
  ].filter((l) => l.href);

  return (
    <section
      ref={ref}
      data-shape={project.shape}
      data-lift="0.32"
      data-scale="1.05"
      className="relative"
      style={cinematic ? { height: "150vh" } : undefined}
    >
      <motion.div
        style={cinematic ? { opacity, y, pointerEvents } : undefined}
        className="relative flex min-h-[100svh] flex-col justify-end px-5 pb-10 pt-[46svh] md:px-8 lg:sticky lg:top-0 lg:min-h-screen lg:pt-24"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-base via-base/70 to-transparent"
        />
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[1500px]"
        >
          <BackToWork slug={project.slug} className="mb-5" />
          <h1 className="display text-[17vw] text-ink lg:text-[min(11vw,25vh)]">{project.title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.18em] text-ink md:text-xs">
            <span className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full" style={{ background: project.accent }} />
              {project.year}
            </span>
            <span aria-hidden="true" className="hidden h-px flex-1 bg-ink/30 lg:block" />
            <span>{project.role}</span>
          </div>
          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <p className="max-w-xl text-lg text-ink/80">{project.subtitle}</p>
            <div className="flex flex-wrap gap-3">
              {links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`rounded-full px-6 py-3 font-mono text-xs uppercase tracking-widest transition-all hover:-translate-y-0.5 ${
                    l.primary
                      ? "bg-accent font-semibold text-[#0c0c0c]"
                      : "border border-ink/40 text-ink hover:border-accent hover:text-accent"
                  }`}
                >
                  {l.label} ↗
                </a>
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}

/** The screenshot flies in tilted and small, then settles flat and wide. */
function Showcase({ project }: { project: Project }) {
  const ref = useRef<HTMLElement>(null);
  const cinematic = useCinematic();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const scale = useTransform(scrollYProgress, [0.25, 0.8], [0.45, 1]);
  const rotateX = useTransform(scrollYProgress, [0.25, 0.8], [38, 0]);
  const rotateZ = useTransform(scrollYProgress, [0.25, 0.8], [-7, 0]);

  if (!project.detailImage) return null;
  return (
    <section
      ref={ref}
      data-shape="ring"
      data-scale="2.1"
      data-dim={cinematic ? 1 : 0.6}
      className="relative"
      style={cinematic ? { height: "190vh" } : undefined}
    >
      <div
        className={
          cinematic
            ? "sticky top-0 flex h-screen items-center justify-center overflow-hidden px-8 pt-14"
            : "px-5 py-16 md:px-8"
        }
      >
        <motion.div
          style={cinematic ? { scale, rotateX, rotateZ, transformPerspective: 1300 } : undefined}
          className="w-full max-w-[min(1200px,136vh)] border border-accent/40 bg-base p-2 shadow-[0_0_120px_-20px_rgba(212,255,63,0.5)]"
        >
          <OptimizedImage
            src={project.detailImage}
            alt={`${project.title} interface`}
            priority
            // Natural height: these screenshots are wider than 16:9 and must not be cropped.
            containerClassName="min-h-[160px] w-full"
          />
        </motion.div>
      </div>
    </section>
  );
}

/** Splits "A → B → C. Notes" into steps without rewording any of it. */
function readArchitecture(text: string) {
  const steps = text.split("→").map((s) => s.trim());
  const last = steps[steps.length - 1];
  const cut = last.match(/^(.*?)(?:\.\s+|\s\|\s)(.+)$/s);
  if (cut) steps[steps.length - 1] = cut[1];
  return { steps: steps.map((s) => s.replace(/\.$/, "")), note: cut?.[2] };
}

function Architecture({ project }: { project: Project }) {
  const { steps, note } = readArchitecture(project.architecture);
  return (
    <section data-shape="slabs" data-side="right" data-lift="0.5" data-scale="0.8" data-dim="0.7" className="px-5 py-24 md:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <Label>Architecture</Label>
          <p className="display mt-3 text-5xl text-ink md:text-7xl">How it works</p>
        </Reveal>
        <ol className="mt-14 flex flex-col lg:flex-row lg:items-stretch">
          {steps.map((step, i) => (
            <li key={step} className="flex flex-1 flex-col lg:flex-row">
              <Reveal delay={i * 0.12} className="flex-1">
                <div className="h-full border border-line bg-base/90 p-6 transition-colors duration-300 hover:border-accent">
                  <span className="font-mono text-xs text-accent">{pad(i + 1)}</span>
                  <p className="mt-4 leading-relaxed text-ink">{step}</p>
                </div>
              </Reveal>
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="flow relative mx-auto h-10 w-px shrink-0 bg-line lg:mx-0 lg:h-px lg:w-10 lg:self-center"
                />
              )}
            </li>
          ))}
        </ol>
        {note && (
          <Reveal delay={0.2}>
            <p className="mt-6 border-l-2 border-accent bg-base/80 px-5 py-4 font-mono text-sm leading-relaxed text-ink/80">
              {note}
            </p>
          </Reveal>
        )}
      </div>
    </section>
  );
}

function NextProject({ project, current }: { project: Project; current: string }) {
  return (
    <section data-shape={project.shape} data-side="right" data-dim="0.85" className="relative">
      <Link
        to={`/work/${project.slug}`}
        className="group flex min-h-[80svh] items-center px-5 py-28 md:px-8 lg:min-h-screen"
      >
        <div className="mx-auto w-full max-w-7xl">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent">Next project</p>
          <p className="display mt-4 text-[15vw] text-ink transition-all duration-500 group-hover:translate-x-4 group-hover:text-accent lg:text-[9vw]">
            {project.title}
          </p>
          <p className="mt-4 text-lg text-ink/70">{project.subtitle} ↗</p>
        </div>
      </Link>
      <div className="absolute inset-x-0 bottom-10 px-5 md:px-8">
        <div className="mx-auto max-w-7xl">
          <BackToWork slug={current} />
        </div>
      </div>
    </section>
  );
}

export default function ProjectDetail() {
  const { slug } = useParams();
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];

  useEffect(() => {
    scrollToTop(true);
  }, [slug]);

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="display text-6xl text-ink">404</h1>
        <p className="text-muted">That project doesn&apos;t exist.</p>
        <Link
          to="/"
          className="rounded-full border border-accent px-6 py-3 font-mono text-xs uppercase tracking-widest text-accent hover:bg-accent hover:text-[#0c0c0c]"
        >
          ← Back home
        </Link>
      </div>
    );
  }

  const next = projects[(index + 1) % projects.length];

  return (
    <>
      <Navbar />
      {/* Keyed so scroll-linked values restart when moving to the next project. */}
      <main key={project.slug}>
        <Intro project={project} />
        <Showcase project={project} />

        <section
          data-shape="burst"
          data-scale="2.6"
          data-dim="0.22"
          className="flex items-center px-5 py-24 md:px-8 lg:min-h-screen"
        >
          <LitText
            text={project.summary}
            className="mx-auto max-w-5xl text-2xl font-medium leading-snug text-ink md:text-4xl md:leading-snug lg:text-5xl lg:leading-[1.2]"
          />
        </section>

        {/* The problem is scattered; the solution assembles into the project's form. */}
        <Chapter shape="burst" text="left" index={0} total={2} label="The case" scale={1.2} length={1.9}>
          <div className="max-w-xl">
            <h2 className="display text-6xl text-ink md:text-7xl">The problem</h2>
            <p className="mt-6 text-lg leading-relaxed text-ink/85 [@media(max-height:760px)]:lg:text-[16px]">
              {project.problem}
            </p>
          </div>
        </Chapter>
        <Chapter shape={project.shape} text="right" index={1} total={2} label="The case" scale={1.25} length={1.9}>
          <div className="max-w-xl">
            <h2 className="display text-6xl text-ink md:text-7xl">The solution</h2>
            <p className="mt-6 text-lg leading-relaxed text-ink/85 [@media(max-height:760px)]:lg:text-[16px]">
              {project.solution}
            </p>
          </div>
        </Chapter>

        <section data-shape="helix" data-side="right" data-lift="0.5" data-scale="0.8" data-dim="0.6" className="px-5 py-24 md:px-8">
          <div className="mx-auto max-w-7xl">
            <Reveal>
              <Label>Key Features</Label>
              <p className="display mt-3 text-5xl text-ink md:text-7xl">What it does</p>
            </Reveal>
            <ol className="mt-14 grid gap-4 md:grid-cols-2">
              {project.features.map((feature, i) => (
                <li key={feature} className={i === project.features.length - 1 && i % 2 === 0 ? "md:col-span-2" : ""}>
                  <Reveal delay={(i % 2) * 0.08} className="h-full">
                    <div className="group flex h-full gap-6 border border-line bg-base/90 p-7 transition-colors duration-300 hover:border-accent">
                      <span className="display text-4xl text-line transition-colors duration-300 group-hover:text-accent">
                        {pad(i + 1)}
                      </span>
                      <p className="self-center text-lg leading-relaxed text-ink/85">{feature}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>

            <Reveal className="mt-20">
              <Label>Tech Stack</Label>
              <ul className="mt-6 flex flex-wrap gap-2.5">
                {project.tech.map((t) => (
                  <li
                    key={t}
                    className="border border-line bg-base/90 px-4 py-2.5 font-mono text-sm text-ink/80 transition-colors hover:border-accent hover:text-accent"
                  >
                    {t}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        <Architecture project={project} />
        <NextProject project={next} current={project.slug} />
      </main>
    </>
  );
}
