import { useState } from "react";
import skills from "../data/skills";

// The skills circle the real hole behind the page: Cosmos.jsx puts each one
// in its place on the disc, holds them still while you look at one, and lights up
// the stream it rides on.
export default function Toolkit() {
  const [active, setActive] = useState(null);

  return (
    <div className="wrap toolkit">
      {/* The one you see is in Cosmos.jsx, so the streams can pass in front of it */}
      <h2 className="unseen">Toolkit</h2>
      <ul className="orbit" data-held={active ? skills.indexOf(active) : undefined}>
        {skills.map((skill) => (
          <li key={skill.name} data-skill={skill.ring}>
            <button
              type="button"
              className={active?.name === skill.name ? "on" : ""}
              aria-label={skill.name}
              onPointerEnter={() => setActive(skill)}
              onPointerLeave={(e) => {
                // On touch screens, keep the last one you tapped
                if (e.pointerType === "mouse") setActive(null);
              }}
              onFocus={() => setActive(skill)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(skill)}
            >
              {skill.short}
            </button>
          </li>
        ))}
      </ul>
      <div className="readout" aria-live="polite">
        {active && <h3>{active.name}</h3>}
        <p>{active ? active.note : "Pick a skill to see what I used it for."}</p>
      </div>
    </div>
  );
}
