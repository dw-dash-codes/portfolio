import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="display text-7xl text-ink md:text-9xl">404</h1>
      <p className="text-lg text-ink/80">This page doesn&apos;t exist.</p>
      <Link
        to="/"
        className="rounded-full border border-accent px-6 py-3 font-mono text-xs uppercase tracking-widest text-accent transition-colors hover:bg-accent hover:text-[#0c0c0c]"
      >
        ← Back home
      </Link>
    </main>
  );
}
