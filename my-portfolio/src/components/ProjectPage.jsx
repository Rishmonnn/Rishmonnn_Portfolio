import { useEffect, useRef } from "react";
import projects from "../data/projects";
import site from "../data/site";
import Artwork from "./Artwork";

/* One project, full screen. The details slide over its title as you scroll. */
export default function ProjectPage({ project, onClose }) {
  const titleRef = useRef(null);
  const index = projects.indexOf(project);
  const next = projects[(index + 1) % projects.length];
  const tone = (i) => (i % 2 ? "dark" : "bright"); // the same as its card

  useEffect(() => {
    const before = document.title;
    const root = document.documentElement;
    document.title = `${project.title} | ${site.name}`;
    root.style.overflow = "hidden"; // the page behind stays where it is
    titleRef.current.focus({ preventScroll: true });
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.title = before;
      root.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [project, onClose]);

  return (
    <div className="project" role="dialog" aria-modal="true" aria-labelledby="project-title">
      <div className="project-scroll" data-pulled>
        <header className={`project-top ${tone(index)}`}>
          <div className="project-art">
            <Artwork kind={project.art} />
          </div>
          <h2 id="project-title" className="giant wrap" tabIndex={-1} ref={titleRef}>
            {project.title}
          </h2>
        </header>

        <div className="sheet project-sheet">
          <div className="wrap project-grid">
            <p className="project-lead">{project.description}</p>
            <div>
              <dl>
                <div>
                  <dt>Type</dt>
                  <dd>{project.category}</dd>
                </div>
                <div>
                  <dt>Year</dt>
                  <dd>{project.year}</dd>
                </div>
                <div>
                  <dt>Built with</dt>
                  <dd>{project.tech.join(", ")}</dd>
                </div>
              </dl>
              <p className="project-links">
                <a href={project.live} target="_blank" rel="noreferrer">
                  See it live
                </a>
                <a href={project.code} target="_blank" rel="noreferrer">
                  Read the code
                </a>
              </p>
            </div>
            {project.story?.map((part) => (
              <section key={part.title}>
                <h3>{part.title}</h3>
                <p>{part.text}</p>
              </section>
            ))}
          </div>
        </div>

        <a className={`project-next ${tone(projects.indexOf(next))}`} href={`#work/${next.slug}`}>
          <span className="wrap">
            <span>Next project</span>
            <b className="giant">{next.title}</b>
          </span>
        </a>
      </div>
      <button className="project-close" onClick={onClose}>
        Close
      </button>
    </div>
  );
}
