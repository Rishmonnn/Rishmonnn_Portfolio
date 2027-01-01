import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { HERO_RUNWAY_VH } from "../config";
import skills from "../data/skills";

/* ---------- EDIT THESE ---------- */
// Short facts on the right
const FACTS = [
  "CpE undergraduate, PHINMA COC",
  "Secretary, CpE Student Body",
  "Building AERIS and AquaReserve",
];
// Tools along the bottom. These match `short` in data/skills.js
const TOOLS = ["ESP32", "C++", "React", "Python", "MySQL"];

export default function Hero() {
  const ref = useRef(null);

  // 0 when the hero starts scrolling, 1 when its runway ends.
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  // The two halves of the name part as you fly between them
  const opacity = useTransform(scrollYProgress, [0, 0.35], [1, 0]);
  const left = useTransform(scrollYProgress, [0, 0.35], [0, -160]);
  const right = useTransform(scrollYProgress, [0, 0.35], [0, 160]);

  // The moon fills the screen, then goes dark into the About section
  const eclipse = useTransform(scrollYProgress, [0.7, 0.96], [0, 1]);

  return (
    <section
      id="home"
      ref={ref}
      className="hero-runway"
      style={{ height: `${HERO_RUNWAY_VH * 100}vh` }}
    >
      <div className="hero-stage">
        <motion.div className="eclipse" style={{ opacity: eclipse }} />

        <motion.div className="hero-grid" style={{ opacity }}>
          <h1 className="hero-name">
            <span className="sr-only">Richmond Ajias, computer engineer</span>
            <motion.span
              className="hero-left"
              style={{ x: left }}
              aria-hidden="true"
            >
              <b>Richmond</b>
              <i>computer</i>
            </motion.span>
            <motion.span
              className="hero-right"
              style={{ x: right }}
              aria-hidden="true"
            >
              <b>Ajias</b>
              <i>engineer</i>
            </motion.span>
          </h1>

          <div className="hero-row">
            <div>
              <p className="hero-role">
                I design the hardware and write the software that makes it
                think.
              </p>
              <a href="#projects" className="btn btn-primary">
                See my projects <span aria-hidden="true">⟶</span>
              </a>
            </div>
            <ul className="hero-facts">
              {FACTS.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </div>
        </motion.div>

        <motion.div className="hero-tools" style={{ opacity }}>
          <p>Core tools</p>
          <ul>
            {skills
              .filter((skill) => TOOLS.includes(skill.short))
              .map((skill) => (
                <li key={skill.name}>{skill.short}</li>
              ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}
