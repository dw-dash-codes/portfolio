import { designServices, designTools, devServices, devTools, type Service, type Tool } from "@/data/content";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

interface Group {
  title: string;
  services: Service[];
  tools: Tool[];
}

const groups: Group[] = [
  { title: "Development", services: devServices, tools: devTools },
  { title: "Graphic design", services: designServices, tools: designTools },
];

function ServiceGroup({ title, services, tools }: Group) {
  return (
    <Reveal>
      <div className="grid border border-line border-t-accent bg-base/90 lg:grid-cols-[340px_1fr]">
        <div className="border-b border-line p-6 lg:border-b-0 lg:border-r lg:p-8">
          <h3 className="display text-4xl text-accent md:text-5xl">{title}</h3>
          <ul className="mt-6 space-y-3.5" aria-label={`${title} tools`}>
            {tools.map((tool) => (
              <li key={tool.name} className="flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="display flex h-10 w-10 shrink-0 items-center justify-center border border-accent/60 text-lg text-accent"
                >
                  {tool.short}
                </span>
                <span>
                  <span className="block text-sm font-semibold leading-tight text-ink">{tool.name}</span>
                  <span className="mt-0.5 block text-xs text-muted">{tool.use}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        {/* The 1px gaps show the line colour, which draws the grid. */}
        <ul className="grid gap-px bg-line sm:grid-cols-2">
          {services.map((service) => (
            <li
              key={service.name}
              className="group bg-base p-5 transition-colors duration-300 last:odd:sm:col-span-2 hover:bg-surface2 lg:p-6"
            >
              <h4 className="display text-2xl text-ink transition-colors duration-300 group-hover:text-accent">
                {service.name}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-ink/75">{service.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}

export default function Services() {
  return (
    <section
      id="services"
      data-shape="laptop"
      data-side="right"
      data-lift="0.56"
      data-scale="0.72"
      data-dim="0.6"
      className="px-5 py-24 md:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeading num="03" label="What I do" title="Services" />
        <div className="mt-14 space-y-8">
          {groups.map((group) => (
            <ServiceGroup key={group.title} {...group} />
          ))}
        </div>
      </div>
    </section>
  );
}
