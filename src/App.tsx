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

export default function App() {
  useEffect(() => {
    // Preload project images during initial load so they display instantly in 0ms
    projects.forEach((p) => {
      if (p.image) {
        const img = new Image();
        img.src = p.image;
      }
      if (p.detailImage) {
        const img = new Image();
        img.src = p.detailImage;
      }
    });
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
