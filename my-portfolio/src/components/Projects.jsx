import projects from "../data/projects";
import useSwallowStack from "../hooks/useSwallowStack";
import Artwork from "./Artwork";

const categories = ["All", ...new Set(projects.map((p) => p.category))];
const LAYOUTS = ["low", "left", "split", "right"]; // .card.low and so on in the CSS

// Two lines of about the same length, so a title can take the whole poster
function twoLines(title) {
  const words = title.split(" ");
  let best = [title, ""];
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const long = (p) => Math.max(p[0].length, p[1].length);
    if (long(pair) < long(best)) best = pair;
  }
  return best;
}

export default function Projects({ filter: active, onFilter }) {
  const stackRef = useSwallowStack(active);
  const visible = projects.filter((p) => active === "All" || p.category === active);

  return (
    <section id="projects" className="work">
      <div className="sheet work-head">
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
        </div>
      </div>

      {/* Each poster falls into the next one: see useSwallowStack */}
      <div className="stack" ref={stackRef} style={{ "--count": visible.length }}>
        <div className="stage">
          {visible.map((project, i) => {
            const [first, second] = twoLines(project.title);
            return (
              <article
                className="slot"
                key={project.slug}
                id={`card-${project.slug}`}
                style={{
                  "--over": visible.length - i,
                  // for fitting the title to the poster, see .card h3
                  "--long": Math.max(first.length, second.length, 5),
                  "--whole": Math.max(project.title.length, 9),
                }}
              >
                <div className={`card ${LAYOUTS[projects.indexOf(project) % LAYOUTS.length]}`}>
                  {/* Swap for <img src=... alt=... /> when you have a screenshot */}
                  <div className="card-art">
                    <Artwork kind={project.art} />
                  </div>
                  <h3>
                    <span>{first}</span> {second && <span>{second}</span>}
                  </h3>
                  <div className="card-body">
                    <p>{project.description}</p>
                    <p className="card-meta">
                      {project.category}, {project.year}. Built with {project.tech.join(", ")}.
                    </p>
                    <p className="card-links">
                      {/* Reaches over the whole poster, see .card-open in the CSS */}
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
            );
          })}
        </div>
      </div>
    </section>
  );
}
