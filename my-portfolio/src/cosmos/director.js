/*
 * Turns scroll position into a picture.
 *
 *   journey 0.00 - 0.22  the headline is swallowed, word by word
 *   journey 0.18 - 0.46  the disc sinks into a funnel and the core ignites
 *   journey 0.46 - 0.52  through the flash
 *   journey 0.50 - 0.90  inside: projects spiral into the centre
 *   journey 0.88 - 1.00  light opens from the centre and becomes the page
 *   loop    0.00 - 1.00  the hole opens in the page, back to journey 0
 */
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Each shot is a camera and a mood. x, y place the hole on screen (-1 to 1)
// cloud is how much sky there is, twist how far it is wound around the hole
const REST = { x: 0.34, y: -0.3, pitch: 0.27, dist: 2.5, lift: 0, pull: 0.1, trail: 0.62, arms: 0, glow: 0.04, flash: 0, dim: 0.85, cloud: 1, twist: 0.5 };
const PLUNGE = { x: 0, y: -0.05, pitch: 0.52, dist: 2.0, lift: -0.35, pull: 1.15, trail: 0.85, arms: 0, glow: 1.5, flash: 0, dim: 1.05, cloud: 0, twist: 3.4 };
const INSIDE = { x: 0, y: 0, pitch: 1.5, dist: 2.7, lift: 0, pull: 0.55, trail: 0.3, arms: 1, glow: 0.05, flash: 0, dim: 1.3, cloud: 0, twist: 3.4 };
const DEEP = { x: 0.45, y: 0.1, pitch: 1.15, dist: 2.3, lift: 0, pull: 0.5, trail: 0.7, arms: 0.35, glow: 0.04, flash: 0, dim: 0.75, cloud: 0, twist: 1.5 };

const mix = (a, b, t) =>
  Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], t)]));

export function journeyShot(p, portrait) {
  const rest = portrait ? { ...REST, x: 0, y: -0.34, pitch: 0.42, dist: 3.1, dim: 1.3 } : REST;
  if (p < 0.5) {
    const shot = mix(rest, PLUNGE, ramp(0.1, 0.46, p));
    shot.glow = lerp(rest.glow, 1.5, Math.pow(ramp(0.2, 0.48, p), 2.5));
    shot.flash = ramp(0.42, 0.49, p);
    return shot;
  }
  const t = ramp(0.5, 1, p);
  return {
    ...INSIDE,
    dist: lerp(3.0, 1.7, t),
    glow: lerp(0.05, 0.9, ramp(0.8, 0.95, p)),
    flash: 1 - ramp(0.5, 0.56, p),
  };
}

export const deepShot = (t) => ({
  ...DEEP,
  x: lerp(0.45, 0.62, t),
  pitch: lerp(1.25, 0.8, t),
});

/*
 * The entrance, by the clock instead of the scroll position. Points of light
 * stretch into trails, the disc dips, and the hole throws the headline out.
 * It ends on exactly the same picture as journeyShot(0).
 */
export const INTRO = { first: 0.75, gap: 0.085, flight: 0.85, end: 2.7 };

export function introShot(shot, seconds) {
  const wake = ramp(0, 1.1, seconds);
  const heave = Math.sin(clamp((seconds - 0.45) / 1.7) * Math.PI) ** 2;
  return {
    ...shot,
    dim: shot.dim * wake,
    cloud: shot.cloud * ramp(0.2, 2.2, seconds),
    trail: shot.trail * lerp(0.03, 1, ramp(0.15, 1.5, seconds)),
    dist: shot.dist + 1.1 * (1 - ramp(0, 2.2, seconds)),
    pull: shot.pull + 0.42 * heave,
    glow: shot.glow + 0.5 * heave,
  };
}

// How deep in the hole word number i still is: 1 inside, 0 in its place
export function introWord(i, seconds) {
  const t = clamp((seconds - INTRO.first - i * INTRO.gap) / INTRO.flight);
  return Math.pow(1 - t, 3);
}

/* Where the mouth of the funnel lands on screen. Everything falls to here. */
export function corePoint(shot, zoom) {
  const depth = -shot.pull - shot.lift;
  const z = shot.dist - depth * Math.sin(shot.pitch);
  return {
    coreX: shot.x,
    coreY: shot.y + (zoom * depth * Math.cos(shot.pitch)) / z,
  };
}

/* Where the hole is right now, in pixels. Cosmos.jsx keeps it up to date. */
export const hole = { x: 0, y: 0 };

/* Anything swallowed follows the same path: round and in, shrinking. */
export function swallow(el, dx, dy, t, turn, tilt = "") {
  const keep = Math.pow(1 - t, 1.35);
  const ang = turn * t * t;
  const c = Math.cos(ang) * keep;
  const s = Math.sin(ang) * keep;
  const x = dx * c - dy * s;
  const y = dx * s + dy * c;
  el.style.transform = 
    `translate(${x - dx}px, ${y - dy}px) ` +
    (tilt && "perspective(1500px) ") + // after the move, so distance doesn't bend it
    `rotate(${ang}rad) scale(${keep}) ${tilt}`;
  el.style.opacity = 1 - ramp(0.82, 0.98, t);
}
