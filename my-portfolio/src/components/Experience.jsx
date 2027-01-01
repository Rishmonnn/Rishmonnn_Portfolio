import experiences from "../data/experience";
import skills from "../data/skills";
import SkillOrbit from "./SkillOrbit";

// No sheet here: the hole shows through behind it
export default function Experience() {
  return (
    <section id="experience" className="deep">
      <div className="wrap">
        <h2 className="tag">Experience</h2>
        <ol className="log">
          {experiences.map((exp) => (
            <li key={exp.rev}>
              <p className="log-when">{exp.period}</p>
              <div>
                <h3>{exp.role}</h3>
                <p className="log-where">{exp.company}</p>
              </div>
              <div>
                <p>{exp.description}</p>
                <p className="log-tech">{exp.tech.join(", ")}</p>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="tag">Toolkit</h2>
        <SkillOrbit skills={skills} />
      </div>
    </section>
  );
}
