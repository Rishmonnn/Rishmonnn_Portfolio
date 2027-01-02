import Cosmos from "./components/Cosmos";
import Navbar from "./components/Navbar";
import About from "./components/About";
import Projects from "./components/Projects";
import Experience from "./components/Experience";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Loop from "./components/Loop";
import { JOURNEY_VH, LOOP_VH } from "./config";

export default function App() {
  return (
    <div style={{ "--journey": JOURNEY_VH, "--loop": LOOP_VH }}>
      <Navbar />
      <Cosmos />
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
    </div>
  );
}
