import { phasePath } from "../moon";

const PHASES = Array.from({ length: 12 }, (_, i) => i / 12);
const TICKS = Array.from({ length: 120 }, (_, i) => i * 3);

// Decorative lunar calendar: twelve phases around a ring, turning slowly.
export default function MoonDial({ style }) {
  return (
    <div className="dial-wrap" style={style} aria-hidden="true">
      <svg className="dial" viewBox="-300 -300 600 600">
        <g fill="none" stroke="currentColor">
          <circle r="296" />
          <circle r="268" />
          <circle r="172" />
          <circle r="120" strokeDasharray="2 8" />
          {TICKS.map((deg) => (
            <line
              key={deg}
              y1={deg % 30 === 0 ? -254 : -262}
              y2="-268"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
        {PHASES.map((phase) => (
          <g key={phase} transform={`rotate(${phase * 360}) translate(0 -214)`}>
            <circle r="27" fill="none" stroke="currentColor" />
            <path d={phasePath(0, 0, 27, phase)} fill="currentColor" />
          </g>
        ))}
      </svg>
    </div>
  );
}
