import { ReactNode, useEffect, useState } from "react";
import { contributions, education, profile } from "@/data/content";

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Ticks on its own, so the rest of the section does not re-render. */
function LocalTime() {
  const [now, setNow] = useState(() => clock.format(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setNow(clock.format(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="tabular-nums">{now}</span>;
}

function CopyEmail() {
  const [note, setNote] = useState("Copy");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setNote("Copied");
    } catch {
      // Clipboard access can be refused; the address stays selectable.
      setNote("Select it");
    }
    window.setTimeout(() => setNote("Copy"), 1800);
  };
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="min-w-0 break-all text-sm text-ink">{profile.email}</span>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy email address"
        className="shrink-0 border border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-ink transition-colors hover:border-accent hover:text-accent"
      >
        <span aria-live="polite">{note}</span>
      </button>
    </div>
  );
}

function Tile({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div
      className={`group bg-base/95 p-4 transition-colors duration-300 hover:bg-surface2 sm:p-5 ${wide ? "col-span-2" : ""}`}
    >
      <dt className="font-mono text-[11px] uppercase tracking-widest text-muted transition-colors duration-300 group-hover:text-accent">
        {label}
      </dt>
      <dd className="mt-2 leading-snug text-ink">{children}</dd>
    </div>
  );
}

const Sub = ({ children }: { children: ReactNode }) => <span className="mt-1 block text-sm text-muted">{children}</span>;

export default function QuickFacts() {
  const degree = education[0];
  const merged = contributions.length;

  return (
    <div>
      <h3 className="font-mono text-xs uppercase tracking-widest text-muted">Quick Facts</h3>
      <dl className="mt-4 grid grid-cols-2 gap-px border border-line bg-line">
        <div className="col-span-2 flex items-center justify-between gap-4 bg-accent p-4 text-[#0c0c0c] sm:p-5">
          <div>
            <dt className="font-mono text-[11px] uppercase tracking-widest">Status</dt>
            <dd className="display mt-1.5 text-3xl">Open to work</dd>
          </div>
          <a
            href="#contact"
            className="shrink-0 rounded-full bg-[#0c0c0c] px-5 py-2.5 font-mono text-[11px] uppercase tracking-widest text-accent transition-transform hover:-translate-y-0.5"
          >
            Hire me
          </a>
        </div>
        <Tile label="Builds">
          Web and mobile apps
          <Sub>MERN · .NET · Azure</Sub>
        </Tile>
        <Tile label="Designs">
          Brands and interfaces
          <Sub>Ai · Ps · Figma · Canva</Sub>
        </Tile>
        <Tile label="Based in">
          {profile.location}
        </Tile>
        <Tile label="My time now">
          <span className="display text-3xl text-accent">
            <LocalTime />
          </span>
        </Tile>
        <Tile label="Studying">
          {degree.title}
          <Sub>{degree.org}</Sub>
        </Tile>
        <Tile label="Open source">
          {merged} merged {merged === 1 ? "pull request" : "pull requests"}
          <a href="#open-source" className="mt-1 block text-sm text-accent hover:underline">
            See it ↑
          </a>
        </Tile>
        <Tile label="Email" wide>
          <CopyEmail />
        </Tile>
      </dl>
    </div>
  );
}
