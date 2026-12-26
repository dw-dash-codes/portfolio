import { skills } from "@/data/content";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

export default function Stack() {
  return (
    <section
      id="stack"
      data-shape="slabs"
      data-side="right"
      data-lift="0.56"
      data-scale="0.72"
      data-dim="0.6"
      className="px-5 py-24 md:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeading num="05" label="Tech Stack" title="Toolbox" />
        <div className="mt-14 border border-line border-t-accent bg-base/90">
          {skills.map((group, gi) => (
            <Reveal key={group.category} delay={gi * 0.05} className="border-b border-line last:border-b-0">
              <div className="group grid lg:grid-cols-[300px_1fr]">
                <div className="flex gap-4 p-6 lg:border-r lg:border-line">
                  <span className="font-mono text-xs text-accent">{String(gi + 1).padStart(2, "0")}</span>
                  <h3 className="font-mono text-sm uppercase leading-relaxed tracking-widest text-ink">
                    {group.category}
                  </h3>
                </div>
                <ul className="flex flex-wrap gap-2.5 px-6 pb-6 lg:pt-6">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="border border-line px-3.5 py-2 font-mono text-xs text-muted transition-colors duration-300 hover:border-accent hover:text-accent group-hover:text-ink"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
