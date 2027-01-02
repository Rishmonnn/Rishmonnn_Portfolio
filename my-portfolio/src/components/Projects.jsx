import projects from "../data/projects";
import useSwallowStack from "../hooks/useSwallowStack";
import Artwork from "./Artwork";

const categories = ["All", ...new Set(projects.map((p) => p.category))];

export default function Projects({ filter: active, onFilter }) {
  const stackRef = useSwallowStack(active);
  const visible = projects.filter(
    (p) => active === "All" || p.category === active,
  );

  return (
    <section id="projects" className="sheet work">
      <div className="wrap">
        <h2 className="giant">Selected works</h2>
        <div className="filters" role="group" aria-label="Filter projects">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => onFilter(category)}
              aria-pressed={active === category}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Each card falls into the next one, in front of the title that stays
            put behind them: see useSwallowStack */}
        <div className="stack" ref={stackRef}>
          {visible.map((project, i) => (
            <article
              className="slot"
              key={project.slug}
              id={`card-${project.slug}`}
              style={{ "--over": visible.length - i }}
            >
              <div className="card">
                {/* Swap for <img src=... alt=... /> when you have a screenshot */}
                <div className="card-art">
                  <Artwork kind={project.art} />
                </div>
                <div className="card-body">
                  <p className="card-meta">
                    <span>{project.category}</span>
                    <span>{project.year}</span>
                  </p>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <ul>
                    {project.tech.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <p className="card-links">
                    {/* Reaches over the whole card, see .card-open in the CSS */}
                    <a
                      className="card-open"
                      href={`#work/${project.slug}`}
                      aria-label={`Open project: ${project.title}`}
                    >
                      Open project
                    </a>
                    <a href={project.live} target="_blank" rel="noreferrer">
                      See it live
                    </a>
                    <a href={project.code} target="_blank" rel="noreferrer">
                      Read the code
                    </a>
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
