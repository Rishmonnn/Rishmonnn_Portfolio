/*
 * Turns scroll position into a picture.
 *
 *   journey 0.00 - 0.33  you fly through the headline
 *   journey 0.00 - 0.39  down to the disc, over the rim, to the mouth of the
 *                        hole
 *   journey 0.39 - 0.54  through the middle of it, down the throat
 *   journey 0.54 - 0.64  the light at the far end, until it fills the view
 *   journey 0.64 - 0.86  the light clears onto the portrait (Profile.jsx)
 *   journey 0.86 - 1.00  which stays until the next section slides over it
 *   loop    0.00 - 1.00  the hole opens in the page, pulls your name in letter
 *                        by letter, and is back at journey 0
 */
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* 1 at night and 0 by day, where you are, with an hour of dusk and dawn */
export function nightAt(timeZone) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" })
    .format(new Date())
    .split(":");
  const hour = Number(h) + Number(m) / 60;
  return hour < 12 ? 1 - ramp(5, 6, hour) : ramp(17.5, 18.5, hour);
}

export const ZOOM = 1.5; // the lens, unless a shot has its own

// Each shot is a camera and a mood. x, y place the hole on screen (-1 to 1)
// pitch looks down, roll tips the horizon, lift below 0 goes down the funnel
// sink is how far down the funnel the light sits: 1 the mouth, 2 the bottom
// lead is what x and y place: 0 the hole itself, 1 the light down inside it
// dust and cloud are how much there is of each, twist winds the clouds up
const REST = { x: 0.34, y: -0.3, pitch: 0.27, roll: 0, dist: 2.5, lift: 0, pull: 0.1, sink: 1, lead: 0, trail: 0.62, arms: 0, glow: 0.04, flash: 0, dim: 0.85, dust: 0.6, cloud: 1, twist: 0.5 };
const LEAN = { x: 0.18, y: -0.1, pitch: 0.31, roll: -0.07, dist: 2, lift: 0, pull: 0.17, sink: 1.5, lead: 0, trail: 0.6, arms: 0, glow: 0.05, flash: 0, dim: 0.9, dust: 0.7, cloud: 0.8, twist: 0.9 };
const RIM = { x: 0.04, y: -0.04, pitch: 0.42, roll: -0.2, dist: 1.35, lift: 0, pull: 0.5, sink: 1.5, lead: 0.5, trail: 0.6, arms: 0, glow: 0.1, flash: 0, dim: 0.95, dust: 1, cloud: 0.25, twist: 1.6 };
const MOUTH = { x: 0, y: -0.04, pitch: 0.64, roll: -0.34, dist: 0.5, lift: -0.3, pull: 1, sink: 1.55, lead: 1, trail: 0.66, arms: 0, glow: 0.2, flash: 0, dim: 1, dust: 1, cloud: 0, twist: 2 };
const THROAT = { x: 0, y: 0, pitch: 0.86, roll: -0.55, dist: 0.13, lift: -1.14, pull: 1.1, sink: 1.65, lead: 1, trail: 0.7, arms: 0, glow: 0.3, flash: 0, dim: 1.1, dust: 1, cloud: 0, twist: 2 };
const LIGHT = { x: 0, y: 0, pitch: 1, roll: -0.8, dist: 0.12, lift: -1.7, pull: 1.15, sink: 1.75, lead: 1, trail: 0.7, arms: 0, glow: 1.5, flash: 0, dim: 1.1, dust: 1, cloud: 0, twist: 2 };
const DEEP = { x: -0.56, y: -0.28, pitch: 0.95, roll: 0.16, dist: 2.3, lift: 0, pull: 0.5, sink: 1, lead: 0, trail: 0.7, arms: 0.2, glow: 0.04, flash: 0, dim: 0.72, dust: 0.45, cloud: 0, twist: 1.5, zoom: ZOOM };
// Seen from twice as far through a longer lens, so the near side isn't huge
const TOOLS = { ...DEEP, pitch: 0.5, roll: -0.09, dist: 4.1, pull: 0.3, arms: 0, dim: 0.85, zoom: 3 };

// A trip between two parts of the page flies at this from further out to close by
export const TRIP = { ...DEEP, x: 0, y: 0, pitch: 0.72, roll: -0.2, dist: 1.9, pull: 0.6, arms: 0, dim: 0.95, dust: 0.9 };

// The flight: where the camera is at which point of the journey
const FLIGHT = [[0, REST], [0.17, LEAN], [0.29, RIM], [0.39, MOUTH], [0.52, THROAT], [0.64, LIGHT]];
export const ENTER = FLIGHT[FLIGHT.length - 1][0]; // behind the light, the portrait takes over here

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
  const tall = { ...REST, x: 0, y: -0.34, pitch: 0.42, dist: 3.1, dim: 1.3 };
  const shot = along(portrait ? [[0, tall], ...FLIGHT.slice(1)] : FLIGHT, p);
  shot.flash = clamp((p - 0.535) / (ENTER - 0.535 - 0.005)) ** 1.5;
  return shot;
}

/*
 * The picture follows the scroll position, but only so fast: however hard you
 * scroll, the flight stays a flight and the light takes its time.
 */
export function follow(shown, p, dt) {
  const slow = ramp(0.45, 0.5, shown) * (1 - ramp(0.75, 0.8, shown));
  const leaving = 1 + 0.4 * ramp(0.95, 1, p) * (1 - slow); // the next section is already arriving
  const step = lerp(0.45, 0.122, slow) * leaving * dt;
  return shown + clamp(p - shown, -step, step);
}

/*
 * Behind Experience, then over to the toolkit as t goes from 0 to 1. There the
 * hole sits at spot, the middle of the skills, and moves with them.
 */
export function deepShot(t, spot, portrait) {
  const from = portrait ? { ...DEEP, x: 0, y: 0.1 } : DEEP;
  const to = { ...TOOLS, ...spot, ...(portrait && { pitch: 1.1 }) };
  return Object.fromEntries(Object.keys(from).map((k) => [k, lerp(from[k], to[k], t)]));
}

/*
 * Where a point on the disc lands on screen: the same sum as project() in
 * engine.js. Returns x and y from -1 to 1, and how big things look there.
 */
export function onDisc(shot, zoom, aspect, r, angle) {
  const up = (-shot.pull * 0.3) / (r + 0.1) - shot.lift;
  const deep = Math.sin(angle) * r;
  const s = Math.sin(shot.pitch);
  const c = Math.cos(shot.pitch);
  const z = shot.dist - (up * s + deep * c);
  const px = Math.cos(angle) * r;
  const py = up * c - deep * s;
  const x = px * Math.cos(shot.roll) - py * Math.sin(shot.roll);
  const y = px * Math.sin(shot.roll) + py * Math.cos(shot.roll);
  return { x: (zoom * x) / aspect / z + shot.x, y: (zoom * y) / z + shot.y, size: shot.dist / z };
}

/*
 * The skills ride the disc together, each at its own angle, so they can never
 * run into each other. Rings are 0 to 2 from the inside out (data/skills.js).
 */
export const RINGS = [0.5, 0.76, 1];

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

/*
 * Where the hole (x, y) and the light in its funnel (coreX, coreY) land on
 * screen. Everything falls to the light.
 */
export function corePoint(shot, zoom, aspect) {
  const depth = -shot.pull * shot.sink - shot.lift;
  const z = Math.max(shot.dist - depth * Math.sin(shot.pitch), 0.2);
  const up = (zoom * depth * Math.cos(shot.pitch)) / z;
  const coreX = (-up * Math.sin(shot.roll)) / aspect;
  const coreY = up * Math.cos(shot.roll);
  const x = shot.x - shot.lead * coreX;
  const y = shot.y - shot.lead * coreY;
  return {
    x,
    y,
    coreX: x + coreX,
    coreY: y + coreY,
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
