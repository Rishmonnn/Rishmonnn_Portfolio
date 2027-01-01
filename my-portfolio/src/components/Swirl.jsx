// A still of the hole, drawn as arcs. Same seed, same drawing.
function arcs(seed, count) {
  let s = seed * 9301 + 49297;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => {
    const r = 14 + Math.pow(rnd(), 0.75) * 190;
    const a = rnd() * Math.PI * 2;
    const len = 0.15 + rnd() * 1.1;
    const pt = (ang, rad) =>
      `${(Math.cos(ang) * rad).toFixed(1)} ${(Math.sin(ang) * rad).toFixed(1)}`;
    return {
      d: `M${pt(a, r)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${pt(a + len, r * 0.94)}`,
      o: (0.12 + Math.pow(rnd(), 2) * 0.88).toFixed(2),
      w: (0.5 + rnd() * 1.1).toFixed(2),
      hot: rnd() < 0.14,
    };
  });
}

const cache = new Map();

export default function Swirl({ seed = 1, count = 190 }) {
  const key = `${seed}-${count}`;
  if (!cache.has(key)) cache.set(key, arcs(seed, count));
  const squash = 0.34 + ((seed * 37) % 60) / 100; // each one is seen from a different angle
  return (
    <svg className="swirl" viewBox="-150 -150 300 300" aria-hidden="true">
      <g transform={`rotate(${(seed * 53) % 180 - 30}) scale(1 ${squash})`} fill="none" strokeLinecap="round">
        {cache.get(key).map((arc, i) => (
          <path key={i} d={arc.d} opacity={arc.o} strokeWidth={arc.w} className={arc.hot ? "hot" : undefined} />
        ))}
      </g>
    </svg>
  );
}
