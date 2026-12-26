import Navbar from "@/components/Navbar";
import ScrollGuide from "@/components/ScrollGuide";
import Hero from "@/components/Hero";
import Experience from "@/components/Experience";
import Work from "@/components/Work";
import Services from "@/components/Services";
import About from "@/components/About";
import Stack from "@/components/Stack";
import Education from "@/components/Education";
import Contact from "@/components/Contact";

export default function Home() {
  return (
    <>
      <Navbar />
      <ScrollGuide />
      <main>
        <Hero />
        <Experience />
        <Work />
        <Services />
        <About />
        <Stack />
        <Education />
        <Contact />
      </main>
    </>
  );
}
