/*
 * One drawing per project, all made of moving light trails.
 *
 * Every scene works in the same space: (0, 0) is the middle of the picture,
 * 1 is half of its shorter side, and it ends at -X..X and -Y..Y. The middle is
 * always the mouth, because that is where the previous card falls in.
 *
 * To add one: write a function that returns draw(g, time, X, Y), put it in
 * `scenes` at the bottom, and use its name as `art` in data/projects.js.
 */
const TAU = Math.PI * 2;
const WHITE = "#ffffff";
const LILAC = "#ad94ff";

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const fract = (v) => v - Math.floor(v);

// Same seed, same drawing, so nothing jumps when a card is redrawn
function random(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/* A trail: bright at the head, fading out behind it. at(s) gives [x, y]. */
function trail(g, at, head, length, width, alpha, color = WHITE) {
  const steps = 4;
  const points = 4;
  g.strokeStyle = color;
  g.lineWidth = width;
  for (let i = 0; i < steps; i++) {
    const from = head - length * (1 - i / steps);
    const to = head - length * (1 - (i + 1) / steps);
    if (to <= 0 || from >= 1) continue;
    g.globalAlpha = alpha * ((i + 1) / steps) ** 1.6;
    g.lineCap = i === steps - 1 ? "round" : "butt"; // round joins would show as beads
    g.beginPath();
    for (let j = 0; j <= points; j++) {
      const [x, y] = at(clamp(from + ((to - from) * j) / points));
      if (j) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
  }
}

function ellipse(g, x, y, rx, ry, from = 0, to = TAU) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, from, to);
  g.stroke();
}

/* Rain lands on a whirlpool, drains through it and fills the tank below */
function water() {
  const rnd = random(11);
  const SQUASH = 0.27;
  const drops = Array.from({ length: 80 }, () => ({
    x: rnd() * 2 - 1,
    z: rnd() * 2 - 1,
    offset: rnd(),
    speed: 0.5 + rnd() * 0.5,
    light: 0.25 + rnd() * 0.75,
  }));
  const whirl = Array.from({ length: 120 }, () => ({
    r: 0.1 + Math.sqrt(rnd()) * 1.05,
    a: rnd() * TAU,
    offset: rnd(),
    light: 0.2 + rnd() ** 2 * 0.8,
    lilac: rnd() < 0.3,
  }));
  const tank = Array.from({ length: 46 }, () => ({
    y: rnd(),
    a: rnd() * TAU,
    speed: 0.5 + rnd() * 0.6,
    light: 0.25 + rnd() * 0.6,
    lilac: rnd() < 0.4,
  }));

  return (g, time, X, Y) => {
    const wide = Math.min(X * 0.98, 1.5);
    for (const d of drops) {
      const land = d.z * 0.22 * (1 - Math.abs(d.x) * 0.6);
      const fall = (s) => [d.x * X, -Y - 0.1 + s * (Y + 0.1 + land)];
      trail(g, fall, fract(d.offset + time * 0.42 * d.speed) * 1.2, 0.17, 0.011, d.light);
    }
    for (const w of whirl) {
      const spin = (s) => {
        const r = w.r * (1 - s) ** 1.3;
        const a = w.a + s * 5.2 + time * 0.1;
        const sink = 0.085 / (r + 0.16) - 0.07;
        return [Math.cos(a) * r * wide, Math.sin(a) * r * wide * SQUASH + sink * 0.32];
      };
      trail(g, spin, fract(w.offset + time * 0.055) * 1.1, 0.13, 0.011, w.light, w.lilac ? LILAC : WHITE);
    }

    // The stream, then the tank with its water turning
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.011;
      trail(g, (s) => [x * (1 - s * 0.4), 0.13 + s * 0.38], fract(i * 0.37 + time * 0.9) * 1.3, 0.5, 0.01, 0.9);
    }
    const [rx, ry, top, level, bottom] = [0.44, 0.085, 0.36, 0.5, 0.86];
    for (const t of tank) {
      const y = level + t.y ** 1.3 * (bottom - level);
      const ring = (s) => {
        const a = t.a + time * t.speed + s * 2.4;
        return [Math.cos(a) * rx * 0.97, y + Math.sin(a) * ry];
      };
      trail(g, ring, 1, 0.9, 0.011, t.light * (1 - t.y * 0.45), t.lilac ? LILAC : WHITE);
    }
    g.strokeStyle = WHITE;
    g.lineWidth = 0.013;
    g.globalAlpha = 0.95;
    ellipse(g, 0, top, rx, ry);
    ellipse(g, 0, bottom, rx, ry, 0, Math.PI);
    g.beginPath();
    g.moveTo(-rx, top);
    g.lineTo(-rx, bottom);
    g.moveTo(rx, top);
    g.lineTo(rx, bottom);
    g.stroke();
  };
}

/* Student records in orbit, each sending its data to the middle */
function records() {
  const rnd = random(23);
  const dust = Array.from({ length: 90 }, () => ({
    r: 0.3 + rnd() * 1.5,
    a: rnd() * TAU,
    len: 0.2 + rnd() * 0.5,
    light: 0.1 + rnd() ** 2 * 0.5,
  }));
  const cards = Array.from({ length: 7 }, (_, i) => ({
    a: (i / 7) * TAU,
    r: i % 2 ? 0.66 : 0.84,
    size: i % 2 ? 0.86 : 1.08,
    bars: [0.9, 0.55 + rnd() * 0.3, 0.35 + rnd() * 0.4],
    pulse: rnd(),
  }));

  return (g, time, X) => {
    const stretch = clamp(X, 1, 1.35);
    for (const d of dust) {
      const arc = (s) => {
        const a = d.a + time * (0.12 / d.r) + s * d.len;
        return [Math.cos(a) * d.r * stretch, Math.sin(a) * d.r];
      };
      trail(g, arc, 1, 1, 0.008, d.light, LILAC);
    }
    const placed = cards.map((c) => {
      const a = c.a + time * 0.06;
      const across = Math.min(c.r * stretch, X - 0.28); // keeps the whole card in view
      return { ...c, a, x: Math.cos(a) * across, y: Math.sin(a) * c.r * 0.86 };
    });
    for (const c of placed) {
      // Curves round as it goes in, like everything else here
      const link = (s) => {
        const keep = (1 - s) ** 1.1;
        const turn = 1.15 * s;
        const [cos, sin] = [Math.cos(turn) * keep, Math.sin(turn) * keep];
        return [c.x * cos - c.y * sin, c.x * sin + c.y * cos];
      };
      for (let k = -1; k <= 1; k++) {
        const lane = (s) => {
          const [x, y] = link(s);
          return [x + k * 0.022 * (1 - s), y + k * 0.022 * (1 - s)];
        };
        trail(g, lane, 1, 1, 0.006, 0.4, LILAC);
        trail(g, lane, fract(c.pulse + k * 0.21 + time * 0.28) * 1.3, 0.28, 0.014, 1);
      }
    }
    for (const c of placed) {
      const [w, h] = [0.44 * c.size, 0.27 * c.size];
      g.save();
      g.translate(c.x, c.y);
      g.rotate(Math.sin(c.a * 2) * 0.13);
      g.globalAlpha = 1;
      g.fillStyle = "#0b0726";
      g.strokeStyle = WHITE;
      g.lineWidth = 0.011;
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, 0.035);
      g.fill();
      g.stroke();
      // Portrait, then name and details
      const px = -w / 2 + h * 0.36;
      g.fillStyle = LILAC;
      g.beginPath();
      g.arc(px, -h * 0.1, h * 0.12, 0, TAU);
      g.fill();
      g.beginPath();
      g.arc(px, h * 0.28, h * 0.2, Math.PI, 0);
      g.fill();
      const left = -w / 2 + h * 0.7;
      const room = w / 2 - h * 0.18 - left;
      c.bars.forEach((length, i) => {
        g.globalAlpha = i ? 0.55 : 1;
        g.fillStyle = WHITE;
        g.fillRect(left, -h * 0.27 + i * h * 0.21, room * length, h * 0.09);
      });
      g.restore();
    }
    g.globalAlpha = 1;
    g.strokeStyle = WHITE;
    g.lineWidth = 0.014;
    ellipse(g, 0, 0, 0.085, 0.085);
  };
}

/* A chip with signals running in from every trace on the board */
function circuit() {
  const rnd = random(37);
  const CHIP = 0.3;
  const traces = [];
  for (let side = 0; side < 4; side++) {
    for (let i = -3; i <= 3; i++) {
      const bend = 0.44 + (3 - Math.abs(i)) * 0.07;
      const spread = i * 0.17;
      const end = 0.95 + rnd() * 1.1;
      traces.push({
        side,
        // pin, first corner, second corner, far end
        path: [
          [CHIP, i * 0.075],
          [bend, i * 0.075],
          [bend + Math.abs(spread), i * 0.075 + spread],
          [Math.max(end, bend + Math.abs(spread) + 0.1), i * 0.075 + spread],
        ],
        offset: rnd(),
        speed: 0.2 + rnd() * 0.16,
        lilac: rnd() < 0.35,
      });
    }
  }
  for (const t of traces) {
    const steps = t.path.slice(1).map((p, i) => Math.hypot(p[0] - t.path[i][0], p[1] - t.path[i][1]));
    const total = steps.reduce((a, b) => a + b, 0);
    t.total = total;
    // s = 0 at the far end, 1 at the pin
    t.at = (s) => {
      let left = (1 - s) * total;
      for (let i = 0; i < steps.length; i++) {
        if (left <= steps[i] || i === steps.length - 1) {
          const k = steps[i] ? clamp(left / steps[i]) : 0;
          const [a, b] = [t.path[i], t.path[i + 1]];
          return turn(t.side, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
        }
        left -= steps[i];
      }
    };
  }
  function turn(side, x, y) {
    return [[x, y], [-y, x], [-x, -y], [y, -x]][side];
  }

  return (g, time) => {
    for (const t of traces) {
      g.globalAlpha = 0.42;
      g.strokeStyle = t.lilac ? LILAC : WHITE;
      g.lineWidth = 0.009;
      g.beginPath();
      t.path.forEach(([x, y], i) => {
        const p = turn(t.side, x, y);
        if (i) g.lineTo(...p);
        else g.moveTo(...p);
      });
      g.stroke();
      const head = fract(t.offset + time * t.speed);
      trail(g, t.at, head * 1.35, 0.35 / t.total, 0.019, 1);
      // A sensor at the far end, lit when it sends
      const [ex, ey] = t.at(0);
      g.globalAlpha = 0.9;
      g.lineWidth = 0.011;
      ellipse(g, ex, ey, 0.026, 0.026);
      g.globalAlpha = (1 - head) ** 3;
      ellipse(g, ex, ey, 0.03 + head * 0.14, 0.03 + head * 0.14);
    }
    g.globalAlpha = 1;
    g.fillStyle = "#0b0726";
    g.strokeStyle = WHITE;
    g.lineWidth = 0.014;
    g.beginPath();
    g.roundRect(-CHIP, -CHIP, CHIP * 2, CHIP * 2, 0.045);
    g.fill();
    g.stroke();
    // The mouth, in the middle of the chip
    for (let i = 0; i < 46; i++) {
      const r = 0.24 * ((i * 0.618) % 1) ** 0.7 + 0.02;
      const arc = (s) => {
        const a = i * 2.4 + (time * 0.14) / (r + 0.06) + s * 1.3;
        const k = r * (1 - s * 0.14);
        return [Math.cos(a) * k, Math.sin(a) * k];
      };
      trail(g, arc, 1, 1, 0.008, 0.35 + (i % 5) * 0.14, i % 3 ? WHITE : LILAC);
    }
  };
}

/* Browser windows, one inside the other, turning as they go down */
function windows() {
  const STEP = 0.74;
  const COUNT = 15;
  return (g, time, X, Y) => {
    const first = Math.max(X / 0.72, Y / 0.5) * 1.15;
    const shift = fract(time * 0.11);
    const lap = Math.floor(time * 0.11);
    for (let i = 0; i < COUNT; i++) {
      const depth = i + shift;
      const size = first * STEP ** depth;
      const [w, h] = [1.44 * size, size];
      const shade = Math.min(1, depth / 2) * clamp((COUNT - depth) / 3);
      const id = i - lap; // stays with the window as it falls
      g.save();
      g.rotate(depth * 0.2 - 0.5 + time * 0.022);
      g.strokeStyle = fract(id / 3) > 0.5 ? LILAC : WHITE;
      g.lineWidth = Math.max(0.005, 0.012 * size ** 0.5);
      g.globalAlpha = shade * 0.8;
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, size * 0.05);
      g.moveTo(-w / 2, -h / 2 + size * 0.1);
      g.lineTo(w / 2, -h / 2 + size * 0.1);
      g.stroke();
      g.fillStyle = WHITE;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.arc(-w / 2 + size * (0.06 + k * 0.05), -h / 2 + size * 0.05, size * 0.014, 0, TAU);
        g.fill();
      }
      // Light running round the frame
      const edge = (s) => {
        const d = fract(s) * (w + h) * 2;
        if (d < w) return [-w / 2 + d, -h / 2];
        if (d < w + h) return [w / 2, -h / 2 + d - w];
        if (d < w * 2 + h) return [w / 2 - (d - w - h), h / 2];
        return [-w / 2, h / 2 - (d - w * 2 - h)];
      };
      const start = fract(id * 0.382 + time * 0.16) * 0.8;
      trail(g, (s) => edge(start + s * 0.2), 1, 1, Math.max(0.008, 0.024 * size ** 0.5), shade);
      g.restore();
    }
  };
}

const scenes = { water, records, circuit, windows };

export default scenes;
