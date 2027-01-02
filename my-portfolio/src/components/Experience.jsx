import experiences from "../data/experience";
import Toolkit from "./Toolkit";

// No sheet here: the hole shows through behind it
export default function Experience() {
  return (
    <section id="experience" className="deep">
      <div className="wrap log-wrap">
        <h2 className="giant">Experience</h2>
        <ol className="log">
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
