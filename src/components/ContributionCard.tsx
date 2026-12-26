import type { Contribution } from "@/data/content";

/** One merged pull request, shown alongside the projects. */
export default function ContributionCard({ item: c }: { item: Contribution }) {
  return (
    <article className="max-w-xl border border-line bg-base/85">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 font-mono text-xs">
        <a
          href={c.projectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-ink transition-colors hover:text-accent"
        >
          {c.project}
        </a>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-base">
          Merged
        </span>
      </header>
      <div className="p-5 md:p-7">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-accent">Open source contribution</p>
        <p className="font-mono text-xs text-muted">
          {c.merged} · {c.about}
        </p>
        <h3 className="mt-3 text-2xl font-semibold leading-snug text-ink">{c.title}</h3>
        <ul className="mt-5 space-y-3">
          {c.points.map((point) => (
            <li key={point} className="flex items-start gap-3 leading-relaxed text-ink/80">
              <span aria-hidden="true" className="font-mono text-accent">
                +
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
        <div className="mt-7 flex flex-wrap gap-3 font-mono text-xs uppercase tracking-widest">
          <a
            href={c.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-accent px-5 py-2.5 text-xs text-base transition-transform hover:-translate-y-0.5"
          >
            Pull request {c.number} ↗
          </a>
          <a
            href={c.issueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-ink/40 px-5 py-2.5 text-ink transition-colors hover:border-accent hover:text-accent"
          >
            Issue {c.issue} ↗
          </a>
        </div>
      </div>
    </article>
  );
}
