import { useState } from "react";
import Cosmos from "./components/Cosmos";
import GravityControls from "./components/GravityControls";
import Navbar from "./components/Navbar";
import About from "./components/About";
import Projects from "./components/Projects";
import Experience from "./components/Experience";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Loop from "./components/Loop";
import SysShell from "./components/SysShell";
import { JOURNEY_VH, LOOP_VH } from "./config";

export default function App() {
  const [gravity, setGravity] = useState({ speed: 1, pull: 1, trail: 1 });

  return (
    <div style={{ "--journey": JOURNEY_VH, "--loop": LOOP_VH }}>
      <Navbar />
      <Cosmos settings={gravity} />
      <main>
        {/* Empty on purpose: this is the scroll distance of the fall */}
        <div id="home" />
        <About />
        <Projects />
        <Experience />
        <Contact />
      </main>
      <Footer />
      <Loop />
      <SysShell />
      <GravityControls
        settings={gravity}
        onChange={(key, value) => setGravity((g) => ({ ...g, [key]: value }))}
      />
    </div>
  );
}
