import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { seoFor } from "@/data/seo";

/** Keeps the tab title and page tags right when moving between routes. */
export default function Seo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = seoFor(pathname);
    document.title = seo.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", seo.description);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!seo.canonical) return canonical?.remove();
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = seo.canonical;
  }, [pathname]);

  return null;
}
