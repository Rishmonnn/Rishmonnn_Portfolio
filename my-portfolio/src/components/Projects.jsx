import projects from "../data/projects";
import useCardSlide from "../hooks/useCardSlide";
import Artwork from "./Artwork";

const categories = ["All", ...new Set(projects.map((p) => p.category))];

const tone = (p) => (projects.indexOf(p) % 2 ? "dark" : "bright"); // the same as its page

// A light in the card follows your mouse
function light(e) {
  const { left, top } = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - top}px`);
}

export default function Projects({ filter: active, onFilter }) {
  const ref = useCardSlide(active);
  const visible = projects.filter((p) => active === "All" || p.category === active);

  function choose(category) {
    onFilter(category);
    // A new set of cards starts from the first one
    const { top } = ref.current.getBoundingClientRect();
    if (top < 0) window.scrollTo({ top: top + window.scrollY, behavior: "instant" });
  }

  return (
    <section
      id="projects"
      className="work sheet"
      ref={ref}
      style={{ "--count": visible.length }}
    >
      <div className="stage">
        <div className="wrap work-head">
          <h2 className="giant">Selected works</h2>
          <div className="filters" role="group" aria-label="Filter projects">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => choose(category)}
                aria-pressed={active === category}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Slides sideways as you scroll: see useCardSlide */}
        <div className="track">
          {visible.map((project) => (
            <article className="slot" key={project.slug} id={`card-${project.slug}`}>
              <div className={`card ${tone(project)}`} onPointerMove={light}>
                {/* Swap for <img src=... alt=... /> when you have a screenshot */}
                <div className="card-art">
                  <Artwork kind={project.art} />
                </div>
                <div className="card-body">
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  {/* Reaches over the whole card, see .card-open in the CSS */}
                  <a
                    className="card-open"
                    href={`#work/${project.slug}`}
                    aria-label={`Open project: ${project.title}`}
                  >
                    Open project<span aria-hidden="true">&#8599;</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
