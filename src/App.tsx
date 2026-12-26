import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";
import ProjectDetail from "@/pages/ProjectDetail";
import Seo from "@/components/Seo";
import SmoothScroll from "@/components/SmoothScroll";
import Cursor from "@/components/Cursor";
import Loader from "@/components/Loader";
import World from "@/components/World";
import { projects } from "@/data/content";
import { worldReady } from "@/lib/boot";

export default function App() {
  useEffect(() => {
    // Fetch project images ahead of time, but only once the 3D scene has
    // arrived: on a slow connection they would hold it, and the loader, up.
    let cancelled = false;
    void worldReady.then(() => {
      if (cancelled) return;
      for (const { image, detailImage } of projects) {
        for (const src of [image, detailImage]) {
          if (!src) continue;
          const img = new Image();
          img.fetchPriority = "low";
          img.src = src;
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <Seo />
      <Loader />
      <SmoothScroll />
      <World />
      <Cursor />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/work/:slug" element={<ProjectDetail />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Analytics />
    </>
  );
}
