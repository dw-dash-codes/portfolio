import { useEffect, useState } from "react";
import { useCinematic } from "@/hooks/useMediaQuery";
import { sections } from "@/data/sections";

/** Side index. Desktop, cinematic mode only. */
export default function ScrollGuide() {
  const cinematic = useCinematic();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!cinematic) return;
    const onScroll = () => {
      const line = window.innerHeight * 0.5;
      let current = 0;
      sections.forEach((s, i) => {
        const el = document.querySelector(s.href);
        if (el && el.getBoundingClientRect().top <= line) current = i;
      });
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [cinematic]);

  if (!cinematic) return null;

  return (
    <nav aria-label="Sections" className="fixed right-4 top-1/2 z-40 -translate-y-1/2">
      <ol className="flex flex-col">
        {sections.map((s, i) => (
          <li key={s.href}>
            <a
              href={s.href}
              aria-current={i === active ? "true" : undefined}
              className="group relative flex h-6 w-6 items-center justify-center"
            >
              <span className="pointer-events-none absolute right-full mr-2 translate-x-2 whitespace-nowrap bg-base/90 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-ink opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                {s.label}
              </span>
              <span
                className={`block border transition-all duration-300 ${
                  i === active
                    ? "h-4 w-4 rotate-45 border-accent bg-accent shadow-[0_0_18px_rgba(212,255,63,0.7)]"
                    : "h-2.5 w-2.5 rotate-45 border-ink/50 group-hover:border-accent"
                }`}
              />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
