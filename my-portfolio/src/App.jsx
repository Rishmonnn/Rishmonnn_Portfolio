import Cosmos from "./components/Cosmos";
import Navbar from "./components/Navbar";
import About from "./components/About";
import Projects from "./components/Projects";
import ProjectPage from "./components/ProjectPage";
import Experience from "./components/Experience";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Loop from "./components/Loop";
import useTravel from "./hooks/useTravel";
import { HOLD_VH, JOURNEY_VH, LOOP_VH } from "./config";

export default function App() {
  const { project, filter, setFilter, close } = useTravel();

  return (
    <div style={{ "--journey": JOURNEY_VH + HOLD_VH, "--loop": LOOP_VH }}>
      {/* Out of reach while a project covers it */}
      <div className="site" inert={Boolean(project)}>
        <Navbar />
        <Cosmos />
        <div className="sheets">
          <main>
            {/* Empty on purpose: this is the scroll distance of the fall */}
            <div id="home" />
            <About />
            <Projects filter={filter} onFilter={setFilter} />
            <Experience />
            <Contact />
          </main>
          <Footer />
          <Loop />
        </div>
      </div>
      {project && <ProjectPage key={project.slug} project={project} onClose={close} />}
      {/* Cosmos.jsx draws trips through the hole here, over everything */}
      <canvas className="portal" aria-hidden="true" />
    </div>
  );
}
