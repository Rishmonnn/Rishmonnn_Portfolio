/*
 * Turns scroll position into a picture.
 *
 *   journey 0.00 - 0.17  the headline is swallowed, word by word
 *   journey 0.04 - 0.22  down to the disc, skimming through its dust
 *   journey 0.22 - 0.45  over the rim, tipping into the funnel
 *   journey 0.45 - 0.60  down the funnel, until the light fills the view
 *   journey 0.60 - 0.93  inside: projects spiral into the centre
 *   journey 0.93 - 1.00  light opens from the centre and becomes the page
 *   loop    0.00 - 1.00  the hole opens in the page, back to journey 0
 */
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Each shot is a camera and a mood. x, y place the hole on screen (-1 to 1)
// pitch looks down, roll tips the horizon, lift below 0 goes down the funnel
// sink is how far down the funnel the light sits: 1 the mouth, 2 the bottom
// dust and cloud are how much there is of each, twist winds the clouds up
const REST = { x: 0.34, y: -0.3, pitch: 0.27, roll: 0, dist: 2.5, lift: 0, pull: 0.1, sink: 1, trail: 0.62, arms: 0, glow: 0.04, flash: 0, dim: 0.85, dust: 0.3, cloud: 1, twist: 0.5 };
const SKIM = { x: 0.16, y: -0.12, pitch: 0.12, roll: -0.2, dist: 1.25, lift: 0, pull: 0.3, sink: 1, trail: 0.6, arms: 0, glow: 0.05, flash: 0, dim: 0.9, dust: 1, cloud: 0.8, twist: 0.9 };
const RIM = { x: 0, y: 0.12, pitch: 0.66, roll: -0.34, dist: 1.35, lift: -0.1, pull: 0.95, sink: 1.5, trail: 0.7, arms: 0, glow: 0.35, flash: 0, dim: 0.9, dust: 1, cloud: 0, twist: 2 };
const FUNNEL = { x: 0, y: 0, pitch: 1.2, roll: -0.7, dist: 1.05, lift: -0.75, pull: 1.15, sink: 2, trail: 0.75, arms: 0, glow: 0.75, flash: 0, dim: 0.95, dust: 1, cloud: 0, twist: 2 };
const LIGHT = { x: 0, y: 0, pitch: 1.5, roll: -1.3, dist: 0.7, lift: -2.3, pull: 1.15, sink: 2, trail: 0.8, arms: 0, glow: 1.5, flash: 0, dim: 1, dust: 1, cloud: 0, twist: 2 };
const INSIDE = { x: 0, y: 0, pitch: 1.5, roll: 0, dist: 2.7, lift: 0, pull: 0.55, sink: 1, trail: 0.3, arms: 1, glow: 0.05, flash: 0, dim: 1.3, dust: 0.5, cloud: 0, twist: 2 };
const DEEP = { x: 0.45, y: 0.1, pitch: 1.15, roll: 0, dist: 2.3, lift: 0, pull: 0.5, sink: 1, trail: 0.7, arms: 0.35, glow: 0.04, flash: 0, dim: 0.75, dust: 0.35, cloud: 0, twist: 1.5 };

// The flight: where the camera is at which point of the journey
const FLIGHT = [[0.04, REST], [0.22, SKIM], [0.34, RIM], [0.45, FUNNEL], [0.6, LIGHT]];
const ENTER = FLIGHT[FLIGHT.length - 1][0]; // behind the flash, the scene changes here

// A smooth curve through the stops: it never pauses at one or swings past it
function along(stops, p) {
  const at = (i) => stops[clamp(i, 0, stops.length - 1)];
  const i = clamp(stops.findLastIndex(([start]) => p >= start), 0, stops.length - 2);
  const [from, a] = at(i);
  const [to, b] = at(i + 1);
  const t = clamp((p - from) / (to - from));
  const slope = (k, n) => (at(n + 1)[1][k] - at(n)[1][k]) / (at(n + 1)[0] - at(n)[0] || 1);
  const lean = (k, n) => {
    const before = slope(k, n - 1);
    const after = slope(k, n);
    return before * after > 0 ? (2 * before * after) / (before + after) : 0;
  };
  return Object.fromEntries(Object.keys(a).map((k) => {
    const span = to - from;
    const rest = (1 + 2 * t) * (1 - t) ** 2 * a[k] + t * t * (3 - 2 * t) * b[k];
    return [k, rest + span * (t * (1 - t) ** 2 * lean(k, i) - t * t * (1 - t) * lean(k, i + 1))];
  }));
}

export function journeyShot(p, portrait) {
  if (p < ENTER) {
    const tall = { ...REST, x: 0, y: -0.34, pitch: 0.42, dist: 3.1, dim: 1.3 };
    const shot = along(portrait ? [[FLIGHT[0][0], tall], ...FLIGHT.slice(1)] : FLIGHT, p);
    shot.flash = clamp((p - 0.48) / (ENTER - 0.48 - 0.005)) ** 1.7;
    return shot;
  }
  const t = ramp(ENTER, 1, p);
  return {
    ...INSIDE,
    dist: lerp(3.0, 1.7, t),
    glow: lerp(0.05, 0.9, ramp(0.86, 0.96, p)),
    flash: (1 - clamp((p - ENTER - 0.005) / 0.13)) ** 1.4,
  };
}

/*
 * The picture follows the scroll position, but only so fast: however hard you
 * scroll, the flight stays a flight and the light takes its time.
 */
export function follow(shown, p, dt) {
  const slow = ramp(0.44, 0.48, shown) * (1 - ramp(0.7, 0.75, shown));
  const leaving = 1 + 0.4 * ramp(0.95, 1, p); // the next section is already arriving
  const step = lerp(0.3, 0.085, slow) * leaving * dt;
  return shown + clamp(p - shown, -step, step);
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

/* Where the light in the funnel lands on screen. Everything falls to here. */
export function corePoint(shot, zoom, aspect) {
  const depth = -shot.pull * shot.sink - shot.lift;
  const z = Math.max(shot.dist - depth * Math.sin(shot.pitch), 0.2);
  const up = (zoom * depth * Math.cos(shot.pitch)) / z;
  return {
    coreX: shot.x - (up * Math.sin(shot.roll)) / aspect,
    coreY: shot.y + up * Math.cos(shot.roll),
    near: REST.dist / z, // how big it looks: 1 from the opening shot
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
