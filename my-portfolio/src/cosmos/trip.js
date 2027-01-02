/*
 * A trip through the hole. It opens over whatever is on screen, the page
 * changes while it covers everything, then the new page opens out of it.
 * Cosmos.jsx runs the clock and draws it; anyone can ask for one:
 *
 *   travel({ jump, leave, arrive, from, to })
 *
 *   jump    makes the change. Called once, while nothing of the page shows
 *   leave   called on the way in with 0 to 1, then 0 to tidy up
 *   arrive  called on the way out with 1 to 0
 *   from/to where the hole opens and closes, { x, y } in pixels. Optional
 */
import { clamp, lerp } from "./director";

export const TRIP_IN = 0.42; // seconds
export const TRIP_OUT = 0.48;

export const trip = {
  ready: false, // Cosmos.jsx is running and can draw it
  phase: null, // null, "in" or "out"
  k: 0, // how far the hole has the page: 0 not at all, 1 completely
  job: null,
  release: () => {}, // lets go of the page it is pulling on
};
let next = null; // asked for while another trip was coming out

export function travel(job) {
  if (!trip.ready) {
    job.jump();
    return;
  }
  if (trip.phase === "out") {
    next = job; // closes again first, see advance()
    return;
  }
  trip.job?.leave?.(0);
  trip.job = job;
  trip.phase = "in";
}

/* One step of the clock. Returns true on the step the page changed. */
export function advance(dt) {
  if (!trip.phase) return false;
  if (trip.phase === "in" || next) {
    trip.k = clamp(trip.k + dt / TRIP_IN);
    if (trip.phase === "in") trip.job.leave?.(trip.k);
    else trip.job.arrive?.(trip.k);
    if (trip.k < 1) return false;
    if (next) {
      trip.job.arrive?.(0);
      trip.job = next;
      next = null;
    }
    trip.job.leave?.(0);
    trip.release(); // full size again, or the jump would measure it wrong
    trip.job.jump();
    trip.phase = "out";
    trip.job.arrive?.(1);
    return true;
  }
  trip.k = clamp(trip.k - dt / TRIP_OUT);
  trip.job.arrive?.(trip.k);
  if (trip.k === 0) {
    trip.phase = null;
    trip.job = null;
  }
  return false;
}

/* Draws the opening over the page, showing what the hole's own canvas shows */
export function createPortal(canvas) {
  const c = canvas.getContext("2d");
  let w = 1;
  let h = 1;
  let shown = false;

  const ring = (x, y, inner, outer, stops) => {
    const g = c.createRadialGradient(x, y, Math.max(inner, 0), x, y, Math.max(outer, 0.01));
    for (const [at, color] of stops) g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  };

  return {
    resize(width, height) {
      w = width;
      h = height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    draw(source, x, y) {
      if (!trip.phase) {
        if (shown) canvas.style.visibility = "hidden";
        shown = false;
        return;
      }
      if (!shown) canvas.style.visibility = "visible";
      shown = true;
      const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 60;
      const opening = trip.phase === "in";
      // Slow to start and then all at once, like everything else that falls in
      const r = far * (opening ? trip.k ** 2.2 : (1 - trip.k) ** 1.7);
      c.globalCompositeOperation = "copy";
      if (source) c.drawImage(source, 0, 0, w, h);
      else {
        c.fillStyle = "#01010d";
        c.fillRect(0, 0, w, h);
      }
      const edge = Math.min(3, r);
      c.globalCompositeOperation = opening ? "destination-in" : "destination-out";
      ring(x, y, r - edge, r, [[0, "#000"], [1, "rgba(0, 0, 0, 0)"]]);
      // The page darkens where it goes over the edge
      c.globalCompositeOperation = "destination-over";
      const dark = "rgba(1, 1, 13, 0.55)";
      const clear = "rgba(1, 1, 13, 0)";
      if (opening) ring(x, y, r - edge, r + 60, [[0, dark], [1, clear]]);
      else ring(x, y, r - 60, r, [[0, clear], [1, dark]]);
    },
  };
}

/* Where the hole is on the way: starts or ends at the place asked for */
export function tripPoint(core) {
  const spot = trip.phase === "in" ? trip.job?.from?.() : trip.job?.to?.();
  if (!spot) return core;
  const t = trip.k * trip.k * (3 - 2 * trip.k);
  return { x: lerp(spot.x, core.x, t), y: lerp(spot.y, core.y, t) };
}
