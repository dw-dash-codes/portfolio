import { designWork, workExperience, type ExperienceItem } from "@/data/content";
import Chapter from "./Chapter";
import OptimizedImage from "./OptimizedImage";
import SectionHeading from "./SectionHeading";

function DesignWork() {
  return (
    <ul className="mt-6 grid max-w-md grid-cols-3 gap-3">
      {designWork.map((piece) => (
        <li key={piece.image}>
          <OptimizedImage src={piece.image} alt={piece.title} containerClassName="aspect-square border border-line" />
        </li>
      ))}
    </ul>
  );
}

function Role({ exp }: { exp: ExperienceItem }) {
  return (
    <div className="max-w-xl">
      <p className="font-mono text-sm font-medium text-accent">{exp.period}</p>
      <h3 className="display mt-3 text-5xl text-ink md:text-6xl [@media(max-height:760px)]:lg:text-5xl">
        {exp.role}
      </h3>
      <p className="mt-3 font-mono font-medium text-ink">{exp.company}</p>
      {exp.location && <p className="mt-1 font-mono text-xs text-muted">{exp.location}</p>}

      <ul className="mt-5 space-y-3">
        {exp.points.map((point) => (
          <li
            key={point}
            className="flex items-start gap-3 text-[16px] leading-relaxed text-ink/80 [@media(max-height:760px)]:lg:text-sm"
          >
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-accent" />
            <span>{point}</span>
          </li>
        ))}
      </ul>

      {exp.tech && (
        <div className="mt-6 flex flex-wrap gap-2">
          {exp.tech.map((t) => (
            <span key={t} className="border border-ink/20 bg-base/50 px-3 py-1 font-mono text-xs text-ink/80">
              {t}
            </span>
          ))}
        </div>
      )}
      {exp.design && designWork.length > 0 && <DesignWork />}
    </div>
  );
}

export default function Experience() {
  return (
    <div>
      <div id="experience" className="px-5 pb-10 pt-24 md:px-8 lg:pb-24">
        <SectionHeading
          num="01"
          label="Experience"
          title="Experience"
          aside={`${workExperience.length} professional ${workExperience.length === 1 ? "role" : "roles"}`}
          className="mx-auto max-w-7xl"
        />
      </div>
      {workExperience.map((exp, i) => (
        <Chapter
          key={exp.role}
          shape={exp.design ? "curve" : "code"}
          text={i % 2 === 0 ? "left" : "right"}
          index={i}
          total={workExperience.length}
          label="The roles"
        >
          <Role exp={exp} />
        </Chapter>
      ))}
    </div>
  );
}
