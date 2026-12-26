import { profile } from "@/data/content";
import QuickFacts from "./QuickFacts";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

export default function About() {
  const [intro, ...rest] = profile.bio;
  return (
    <section
      id="about"
      data-shape="chai"
      data-side="right"
      data-lift="0.12"
      data-scale="1.1"
      data-dim="0.8"
      className="relative px-5 py-24 md:px-8"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-full bg-base/60 lg:w-3/4 lg:bg-transparent lg:bg-gradient-to-r lg:from-base/90 lg:via-base/70 lg:to-transparent"
      />
      <div className="relative mx-auto max-w-7xl">
        <SectionHeading num="04" label="Developer and designer" title="About" />
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <Reveal>
              <p className="text-2xl font-medium leading-snug text-ink md:text-4xl md:leading-snug">{intro}</p>
            </Reveal>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {profile.crafts.map((craft, i) => (
                <Reveal key={craft.title} delay={i * 0.1} className="h-full">
                  <div className="h-full border border-line bg-base/85 p-6 transition-colors duration-300 hover:border-accent">
                    <h3 className="display text-3xl text-accent">{craft.title}</h3>
                    <p className="mt-4 leading-relaxed text-ink/85">{craft.detail}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            {rest.map((para) => (
              <Reveal key={para}>
                <p className="mt-8 text-lg leading-relaxed text-ink/85">{para}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.2}>
            <QuickFacts />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
