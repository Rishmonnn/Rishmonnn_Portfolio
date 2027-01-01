import { useState } from "react";
import MoonStorm from "./components/MoonStorm";
import StormControls from "./components/StormControls";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Projects from "./components/Projects";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Experience from "./components/Experience";
import SysShell from "./components/SysShell";

export default function App() {
  const [storm, setStorm] = useState({
    strikes: 1,
    glow: 1,
    phase: 0.44, // 0 = new moon, 0.5 = full
  });

  const handleSettingChange = (key, value) => {
    setStorm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <>
      <MoonStorm {...storm} />
      <StormControls settings={storm} onChange={handleSettingChange} />
      <SysShell />
      <Navbar />
      <main>
        <Hero />
        <About />
        <Experience />
        <Projects />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
