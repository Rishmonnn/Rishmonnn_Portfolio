import { useEffect, useRef } from "react";
import experiences from "../data/experience";
import Toolkit from "./Toolkit";

// No sheet here: the hole shows through behind it
export default function Experience() {
  const ref = useRef(null);

  // The job you are reading is lit, and so is its stream in the hole (Cosmos.jsx)
  useEffect(() => {
    const log = ref.current;
    const jobs = [...log.children];
    const view = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const i = jobs.indexOf(target);
          target.toggleAttribute("data-on", isIntersecting);
          if (isIntersecting) log.dataset.at = i;
          else if (log.dataset.at === String(i)) delete log.dataset.at;
        }
      },
      { rootMargin: "-50% 0px -49.9% 0px" }, // a line across the middle
    );
    for (const job of jobs) view.observe(job);
    return () => view.disconnect();
  }, []);

  return (
    <section id="experience" className="deep">
      <div className="wrap log-wrap">
        <h2 className="giant">Experience</h2>
        <ol className="log" ref={ref}>
          {experiences.map((exp) => (
            <li key={exp.rev}>
              <div>
                <h3>{exp.role}</h3>
                <p className="log-where">{exp.company}</p>
                <p className="log-when">{exp.period}</p>
              </div>
              <div>
                <p>{exp.description}</p>
                <p className="log-tech">{exp.tech.join(", ")}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <Toolkit />
    </section>
  );
}
