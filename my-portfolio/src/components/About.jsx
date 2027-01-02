import { Fragment, useEffect, useRef } from "react";
import site, { channels } from "../data/site";

const STATEMENT =
  "I specialize in the intersection where high-level software architecture meets low-level hardware control.";

const bio = [
  "I am a Computer Engineering undergraduate at PHINMA COC and the Secretary of the CpE Student Body Organization.",
  "My work revolves around building systems that solve tangible problems, from architecting AERIS, a full-stack student information and AI-advising platform, to prototyping AquaReserve, an automated ESP32-driven rainwater harvesting and UV-C sterilization system. I don't just want to write code; I want to understand the physical circuits and state-machine logic executing it.",
  "Whether I am breadboarding 7400-series logic gates, theorycrafting complex system mechanics and damage formulas, or pacing myself through a 10-week half-marathon training block, my approach remains the same: break the system down to its core components, optimize the variables, and build it back up to run flawlessly.",
];

// The second half of the portrait page: the portrait stays where it is behind
// this, while your name scrolls away and your bio comes up (see Cosmos.jsx)
export default function About() {
  const ref = useRef(null);

  // The statement inks in, word by word, as it crosses the screen
  useEffect(() => {
    const el = ref.current;
    const words = [...el.children];
    const ink = () => {
      const { top } = el.getBoundingClientRect();
      const t = (window.innerHeight * 0.85 - top) / (window.innerHeight * 0.55);
      words.forEach((word, i) => word.classList.toggle("on", t > i / words.length));
    };
    ink();
    window.addEventListener("scroll", ink, { passive: true });
    return () => window.removeEventListener("scroll", ink);
  }, []);

  return (
    <section id="about" className="about">
      <h2 className="unseen">About</h2>
      <div className="about-words">
        <p className="statement" ref={ref}>
          {STATEMENT.split(" ").map((word, i) => (
            <Fragment key={i}>
              <span>{word}</span>{" "}
            </Fragment>
          ))}
        </p>
        <div className="bio">
          {bio.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <p className="now">
            <b>Currently</b> {site.currently}
          </p>
          <p className="bio-links">
            {channels.map(({ label, href }) => (
              <a key={label} href={href} target="_blank" rel="noreferrer">
                {label}
              </a>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
