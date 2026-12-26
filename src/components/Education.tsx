import { education } from "@/data/content";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

export default function Education() {
  return (
    <section
      id="education"
      data-shape="stairs"
      data-side="right"
      data-lift="0.5"
      data-scale="0.85"
      data-dim="0.6"
      className="px-5 py-24 md:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeading num="06" label="Education & Certifications" title="Journey" />
        <ol className="mt-14 grid gap-4 lg:grid-cols-3">
          {education.map((item, i) => (
            <li key={item.title}>
              <Reveal delay={i * 0.08} className="h-full">
                <div className="h-full border border-line bg-base/90 p-7 transition-colors duration-300 hover:border-accent">
                  <span className="font-mono text-sm text-accent">{item.period}</span>
                  <h3 className="mt-6 text-2xl font-semibold leading-snug text-ink">{item.title}</h3>
                  <p className="mt-2 font-mono text-sm text-muted">{item.org}</p>
                  <p className="mt-4 leading-relaxed text-ink/70">{item.detail}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
