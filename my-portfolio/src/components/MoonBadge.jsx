import { phasePath } from "../moon";

const CRATERS = [
  [72, 66, 17], [116, 52, 9], [134, 92, 14], [88, 112, 11],
  [60, 126, 7], [122, 142, 18], [86, 158, 8], [150, 122, 6], [100, 82, 5],
];

// Project artwork: a moon at the given phase, struck by a bolt.
export default function MoonBadge({ phase }) {
  const shadow = phasePath(100, 100, 82, phase + 0.5);
  return (
    <svg className="moon-badge" viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="97" className="badge-halo" />
      <circle cx="100" cy="100" r="82" fill="#7d52ff" />
      {CRATERS.map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r} fill="#3a17b0" />
          <circle cx={x + r * 0.14} cy={y + r * 0.14} r={r * 0.84} fill="#6a3df5" />
        </g>
      ))}
      <path d={shadow} fill="#01010d" opacity="0.9" />
      {/* mint rim light */}
      <path className="badge-rim" d="M128 23A82 82 0 0 1 128 177" />
      <path
        className="badge-bolt"
        d="M128 2 78 96 104 92 70 198 142 78 112 83 150 2Z"
      />
    </svg>
  );
}
