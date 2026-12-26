import { PointerEvent, useRef } from "react";
import { Link } from "react-router-dom";
import { contributions, projects, type Project } from "@/data/content";
import Chapter from "./Chapter";
import ContributionCard from "./ContributionCard";
import OptimizedImage from "./OptimizedImage";
import Scramble from "./Scramble";
import SectionHeading from "./SectionHeading";

const total = projects.length + contributions.length;

/** Marks the project in the URL, so the browser's back button returns to it too. */
const remember = (slug: string) => window.history.replaceState(window.history.state, "", `#work-${slug}`);

/** The project screenshot, tilting towards the pointer. */
function Screen({ project }: { project: Project }) {
  const ref = useRef<HTMLDivElement>(null);

  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || !ref.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    ref.current.style.transform = `perspective(900px) rotateX(${-y * 12}deg) rotateY(${x * 14}deg) scale(1.03)`;
  };
  const rest = () => {
    if (ref.current) ref.current.style.transform = "";
  };

  return (
    <div onPointerMove={tilt} onPointerLeave={rest}>
      <div ref={ref} className="transition-transform duration-300 ease-out">
        <Link
          to={`/work/${project.slug}`}
          onClick={() => remember(project.slug)}
          aria-label={`${project.title} case study`}
          className="group block border border-accent/40 bg-base p-2 shadow-[0_0_80px_-20px_rgba(212,255,63,0.45)] transition-colors hover:border-accent"
        >
          <div className="flex items-center justify-between px-1 pb-2 font-mono text-[10px] uppercase tracking-widest text-muted">
            <span>{project.slug}</span>
            <span className="text-accent">{project.year}</span>
          </div>
          <OptimizedImage
            src={project.image}
            alt={`${project.title} interface`}
            className="group-hover:scale-105"
            containerClassName="aspect-video w-full"
          />
        </Link>
      </div>
    </div>
  );
}

export default function Work() {
  return (
    <div>
      <div id="work" className="px-5 pb-10 pt-24 md:px-8 lg:pb-24">
        <SectionHeading
          num="02"
          label="Selected Work"
          title="Projects"
          aside={`${projects.length} case studies · ${contributions.length} open source`}
          className="mx-auto max-w-7xl"
        />
      </div>
      {projects.map((p, i) => (
        <Chapter
          key={p.slug}
          anchor={`work-${p.slug}`}
          shape={i % 2 === 0 ? "ring" : "helix"}
          scale={i % 2 === 0 ? 1.6 : 1.35}
          text={i % 2 === 0 ? "left" : "right"}
          index={i}
          total={total}
          label="The work"
          length={1.9}
          media={<Screen project={p} />}
        >
          <div className="max-w-lg">
            <h3 className="display text-6xl text-ink md:text-7xl">{p.title}</h3>
            <p className="mt-4 font-mono text-xs uppercase leading-relaxed tracking-widest text-accent">
              {p.subtitle}
            </p>
            <p className="mt-5 leading-relaxed text-ink/80">{p.summary}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {p.tech.slice(0, 4).map((t) => (
                <span
                  key={t}
                  className="border border-ink/20 bg-base/50 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-ink/80"
                >
                  {t}
                </span>
              ))}
            </div>
            <Link
              to={`/work/${p.slug}`}
              onClick={() => remember(p.slug)}
              className="mt-7 inline-block rounded-full border border-ink/40 px-6 py-2.5 font-mono text-xs uppercase tracking-widest text-ink transition-colors hover:border-accent hover:bg-accent hover:text-base"
            >
              <Scramble text="Case study" on="hover" /> ↗
            </Link>
          </div>
        </Chapter>
      ))}
      {contributions.map((c, i) => (
        <Chapter
          key={c.url}
          anchor={i === 0 ? "open-source" : undefined}
          shape="merge"
          text={(projects.length + i) % 2 === 0 ? "left" : "right"}
          index={projects.length + i}
          total={total}
          label="Open source"
        >
          <ContributionCard item={c} />
        </Chapter>
      ))}
    </div>
  );
}
