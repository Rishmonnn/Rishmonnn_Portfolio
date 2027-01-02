import { useEffect, useState } from "react";
import site, { channels } from "../data/site";
// To change the picture, replace this file with a cut-out of the same name:
// transparent background, facing left, at least 1400px tall
import portrait from "../assets/portrait.webp";

const time = new Intl.DateTimeFormat("en-US", {
  timeZone: site.timeZone,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);
  return <time>{time.format(now)}</time>;
}

// What the light opens onto. Cosmos.jsx moves it with --in (0 to 1), --mx and
// --my, draws the dust in the two canvases, and points the light on
// the edge of the portrait at the cursor with --lx and --ly.
// portrait-rim.webp is that edge: make a new one if you change the picture.
export default function Profile({ ref }) {
  return (
    <section className="profile" aria-label="Profile" ref={ref}>
      <canvas data-ring aria-hidden="true" />
      <h2 className="profile-name">
        {site.name.split(" ").map((part) => (
          <span key={part}>{part} </span>
        ))}
      </h2>
      <div className="profile-photo">
        <img src={portrait} alt="Richmond's avatar: a cat in glasses, a collar and a tie" />
        <div className="profile-rim" />
      </div>
      <div className="profile-shade" />
      <canvas data-ring aria-hidden="true" />

      <dl className="profile-facts">
        <div>
          <dt>Studying at</dt>
          <dd>{site.school}</dd>
        </div>
        <div>
          <dt>Local time</dt>
          <dd>
            <Clock />
          </dd>
        </div>
      </dl>

      <div className="profile-focus">
        <h3>What I work on</h3>
        <ul>
          {site.focus.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="profile-about">
        <p>{site.line}</p>
        {channels.map(({ label, href }) => (
          <a key={label} href={href} target="_blank" rel="noreferrer">
            {label}
          </a>
        ))}
      </div>
      <a className="profile-cta" href="#contact">
        Get in touch <span aria-hidden="true">&#8599;</span>
      </a>
    </section>
  );
}
