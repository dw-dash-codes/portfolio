import Reveal from "./Reveal";
import Scramble from "./Scramble";

type Props = {
  num: string;
  label: string;
  title: string;
  aside?: string;
  className?: string;
};

export default function SectionHeading({ num, label, title, aside, className = "" }: Props) {
  return (
    <Reveal className={className}>
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent">
        <Scramble text={`[ ${num} ] ${label}`} />
      </p>
      <div className="mt-3 flex items-end justify-between gap-6">
        <h2 className="display text-6xl text-ink md:text-8xl">{title}</h2>
        {aside && <span className="hidden pb-2 font-mono text-xs text-muted md:block">{aside}</span>}
      </div>
    </Reveal>
  );
}
