import { useEffect, useRef } from "react";
import { HERO_RUNWAY_VH } from "../config";
import { phasePath } from "../moon";

/* ---------- small math helpers ---------- */
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const rand = (lo, hi) => lo + Math.random() * (hi - lo);

// Seeded, so the moon has the same face on every visit
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/* ---------- look & feel (tweak these) ---------- */
const MOON_SIZE = 0.41; // moon radius, as a share of the shorter screen side
const STRIKE_GAP = [1.5, 3.6]; // seconds between strikes at strike rate 1x
const MIN_GAP = 0.5; // never strike faster than this: rapid flashing can trigger seizures
const SKY_FLASH = 0.16; // how much a strike lights the sky. Keep it subtle
const BOLT_LIFE = 0.6; // seconds a bolt stays visible

/* ---------- pre-rendered sprites ---------- */
function makeMoon(size) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d");
  const r = size / 2;
  const rnd = seeded(77);

  x.beginPath();
  x.arc(r, r, r - 1, 0, TAU);
  x.clip();
  x.fillStyle = "#7a4dff";
  x.fillRect(0, 0, size, size);

  // The seas: overlapping soft blue patches
  const seas = [
    [0.36, 0.3, 0.2], [0.48, 0.24, 0.13], [0.6, 0.33, 0.15],
    [0.68, 0.44, 0.13], [0.27, 0.46, 0.2], [0.33, 0.6, 0.15],
    [0.56, 0.47, 0.1], [0.79, 0.35, 0.07], [0.47, 0.66, 0.09],
  ];
  for (const [sx, sy, sr] of seas) {
    for (let i = 0; i < 7; i++) {
      const px = (sx + (rnd() - 0.5) * sr) * size;
      const py = (sy + (rnd() - 0.5) * sr) * size;
      const pr = sr * size * (0.45 + rnd() * 0.5);
      const g = x.createRadialGradient(px, py, pr * 0.3, px, py, pr);
      g.addColorStop(0, "rgba(38, 10, 140, 0.3)");
      g.addColorStop(1, "rgba(38, 10, 140, 0)");
      x.fillStyle = g;
      x.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
  }

  // Bright rays from the big southern crater
  const tx = 0.56 * size;
  const ty = 0.83 * size;
  for (let i = 0; i < 26; i++) {
    const a = rnd() * TAU;
    const len = size * (0.12 + rnd() * 0.38);
    x.strokeStyle = `rgba(178, 150, 255, ${0.1 + rnd() * 0.22})`;
    x.lineWidth = size * (0.002 + rnd() * 0.006);
    x.beginPath();
    x.moveTo(tx, ty);
    x.lineTo(tx + Math.cos(a) * len, ty + Math.sin(a) * len);
    x.stroke();
  }

  // Craters: shaded floor, shadowed upper-left wall, lit lower-right wall
  const crater = (cx, cy, cr) => {
    x.fillStyle = "rgba(44, 14, 160, 0.32)";
    x.beginPath();
    x.arc(cx, cy, cr, 0, TAU);
    x.fill();
    x.lineWidth = Math.max(1, cr * 0.13);
    x.strokeStyle = "rgba(20, 4, 90, 0.5)";
    x.beginPath();
    x.arc(cx, cy, cr, Math.PI * 0.85, Math.PI * 1.65);
    x.stroke();
    x.strokeStyle = "rgba(190, 166, 255, 0.6)";
    x.beginPath();
    x.arc(cx, cy, cr, -Math.PI * 0.15, Math.PI * 0.65);
    x.stroke();
  };
  for (let i = 0; i < 420; i++) {
    const a = rnd() * TAU;
    const d = Math.sqrt(rnd()) * r * 0.96;
    crater(
      r + Math.cos(a) * d,
      r + Math.sin(a) * d,
      size * (0.002 + Math.pow(rnd(), 7) * 0.026),
    );
  }
  crater(tx, ty, size * 0.032);
  crater(0.35 * size, 0.47 * size, size * 0.024);

  // Roundness: the limb falls off into shadow
  const limb = x.createRadialGradient(r * 1.1, r * 0.9, r * 0.5, r, r, r);
  limb.addColorStop(0, "rgba(10, 2, 50, 0)");
  limb.addColorStop(0.7, "rgba(10, 2, 50, 0.22)");
  limb.addColorStop(1, "rgba(10, 2, 50, 0.7)");
  x.fillStyle = limb;
  x.fillRect(0, 0, size, size);
  return c;
}

function makeCloud(seed, rgb) {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 320;
  const x = c.getContext("2d");
  const rnd = seeded(seed);
  for (let i = 0; i < 70; i++) {
    const t = rnd();
    const arch = Math.sin(t * Math.PI);
    const pr = 30 + rnd() * 75 * (0.4 + arch);
    const px = 110 + t * 680;
    const py = 215 - rnd() * 110 * arch;
    const g = x.createRadialGradient(px, py - pr * 0.2, 0, px, py, pr);
    g.addColorStop(0, `rgba(${rgb}, 0.34)`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    x.fillStyle = g;
    x.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  }
  return c;
}

/* ---------- lightning ---------- */
// Midpoint displacement: keep splitting the line and nudging the middle
function jagged(x1, y1, x2, y2, rough) {
  let pts = [[x1, y1], [x2, y2]];
  let offset = Math.hypot(x2 - x1, y2 - y1) * rough;
  while (offset > 3) {
    const next = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const o = (Math.random() - 0.5) * offset;
      next.push([
        (ax + bx) / 2 - ((by - ay) / len) * o,
        (ay + by) / 2 + ((bx - ax) / len) * o,
      ]);
      next.push(pts[i]);
    }
    pts = next;
    offset *= 0.54;
  }
  return pts;
}

function makeBolt(x1, y1, x2, y2) {
  const main = jagged(x1, y1, x2, y2, 0.24);
  const lines = [{ pts: main, width: 1, from: 0 }];
  const len = Math.hypot(x2 - x1, y2 - y1);
  const dir = Math.atan2(y2 - y1, x2 - x1);
  const forks = 3 + Math.floor(Math.random() * 4);
  for (let i = 0; i < forks; i++) {
    const at = rand(0.12, 0.8);
    const [fx, fy] = main[Math.floor(at * (main.length - 1))];
    const a = dir + rand(0.3, 0.85) * (Math.random() < 0.5 ? -1 : 1);
    const l = len * rand(0.12, 0.36) * (1.1 - at * 0.6);
    lines.push({
      pts: jagged(fx, fy, fx + Math.cos(a) * l, fy + Math.sin(a) * l, 0.26),
      width: 0.45,
      from: at,
    });
  }
  return { lines, age: 0 };
}

export default function MoonStorm({ strikes = 1, glow = 1, phase = 0.69 }) {
  const canvasRef = useRef(null);
  const redrawRef = useRef(null);

  // Keep settings fresh without rebuilding the scene
  const settingsRef = useRef({ strikes, glow, phase });
  useEffect(() => {
    settingsRef.current = { strikes, glow, phase };
    redrawRef.current?.();
  }, [strikes, glow, phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const moon = makeMoon(window.innerWidth < 768 ? 800 : 1200);
    const farCloud = makeCloud(11, "112, 66, 255");
    const nearCloud = makeCloud(29, "6, 3, 32");
    const stars = Array.from({ length: 170 }, () => ({
      x: Math.random(),
      y: Math.random(),
      depth: rand(0.2, 1),
      size: rand(0.6, 2.2),
      twinkle: rand(0, TAU),
    }));

    let w = 0;
    let h = 0;
    let portrait = false;
    let rafId = 0;
    let lastTime = performance.now();
    let lastScroll = window.scrollY;
    let velocity = 0;
    let time = 0;
    let flash = 0;
    let nextStrike = 0.5;
    let sinceStrike = 1;
    let cleared = false;
    let bolts = [];
    let arcs = [];
    let arcTimer = 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      portrait = w <= 900 || w < h; // matches the hero media query in index.css
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bolts = [];
    }

    const progressAt = (y) => clamp(y / ((HERO_RUNWAY_VH - 1) * h), 0, 1);

    function moonAt(progress) {
      const fall = Math.pow(progress, 2.2);
      const R0 = Math.min(w, h) * (portrait ? 0.4 : MOON_SIZE);
      const cover = Math.hypot(w, h) * 0.62; // big enough to fill the screen
      return {
        R: lerp(R0, cover, fall),
        cx: w * 0.5 + mouse.x * 10,
        cy: h * lerp(portrait ? 0.34 : 0.48, 0.5, progress) + mouse.y * 8,
        // Turns to full as you get closer
        phase: lerp(settingsRef.current.phase, 0.5, smoothstep(0, 0.6, progress)),
      };
    }

    function strike(m, x, y) {
      if (sinceStrike < MIN_GAP) return;
      sinceStrike = 0;
      flash = 1;
      if (x !== undefined) {
        bolts.push(makeBolt(x + rand(-0.15, 0.15) * w, -20, x, y));
      } else if (Math.random() < 0.5) {
        // Off the edge of the moon and down into the clouds
        const a = rand(0.15, 0.85) * Math.PI;
        const sx = m.cx + Math.cos(a) * m.R;
        const sy = m.cy + Math.sin(a) * m.R;
        bolts.push(makeBolt(sx, sy, sx + Math.cos(a) * w * 0.25, h * 0.96));
      } else {
        const sx = rand(0.05, 0.95) * w;
        bolts.push(makeBolt(sx, -20, sx + rand(-0.2, 0.2) * w, h * rand(0.6, 0.92)));
      }
    }

    /* Small sparks that crawl around the rim of the moon */
    function makeArcs(m) {
      arcs = Array.from({ length: portrait ? 4 : 7 }, () => {
        const a = rand(0, TAU);
        const span = rand(0.12, 0.45);
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const lift = Math.sin((i / 12) * Math.PI) * rand(0, 0.09);
          const t = a + (i / 12) * span;
          pts.push([
            Math.cos(t) * m.R * (1 + lift),
            Math.sin(t) * m.R * (1 + lift),
          ]);
        }
        return pts;
      });
    }

    function trace(pts, upto = 1) {
      const n = Math.max(2, Math.ceil(pts.length * upto));
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n && i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    }

    function strokeElectric(width, alpha) {
      const g = settingsRef.current.glow;
      for (const [mul, a, color] of [
        [13, 0.1 * g, "#3fd99a"],
        [5, 0.28 * g, "#88f9c0"],
        [1, 1, "#ffffff"],
      ]) {
        ctx.lineWidth = width * mul;
        ctx.globalAlpha = clamp(alpha * a, 0, 1);
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    }

    function drawSky(m) {
      const g = ctx.createRadialGradient(
        m.cx, m.cy, m.R * 0.6, m.cx, m.cy, Math.hypot(w, h) * 0.95 + m.R,
      );
      g.addColorStop(0, "#7a48ff");
      g.addColorStop(0.28, "#6331fb");
      g.addColorStop(0.62, "#3212a8");
      g.addColorStop(1, "#0d0533");
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const ground = ctx.createLinearGradient(0, h * 0.5, 0, h);
      ground.addColorStop(0, "rgba(1, 1, 13, 0)");
      ground.addColorStop(1, "rgba(1, 1, 13, 0.92)");
      ctx.fillStyle = ground;
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      if (flash > 0) {
        ctx.globalAlpha = clamp(flash * SKY_FLASH * settingsRef.current.glow, 0, 0.3);
        ctx.fillStyle = "#c9ffe4";
        ctx.fillRect(0, 0, w, h);
      }
    }

    function drawStars(scrollY) {
      const streak = clamp(Math.abs(velocity) * 0.012, 0, 28);
      ctx.fillStyle = "#fff";
      for (const s of stars) {
        const y = (((s.y * h - scrollY * s.depth * 0.3) % h) + h) % h;
        ctx.globalAlpha =
          s.depth * (0.65 + 0.35 * Math.sin(time * 1.6 + s.twinkle));
        ctx.fillRect(s.x * w, y, s.size, s.size + streak * s.depth);
      }
    }

    function drawMoon(m) {
      const { cx, cy, R } = m;
      const g = settingsRef.current.glow;
      const halo = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 2.1);
      halo.addColorStop(0, "rgba(150, 112, 255, 0.75)");
      halo.addColorStop(0.25, "rgba(125, 80, 255, 0.3)");
      halo.addColorStop(1, "rgba(99, 49, 251, 0)");
      ctx.globalAlpha = clamp((0.75 + flash * 0.25) * g, 0, 1);
      ctx.fillStyle = halo;
      ctx.fillRect(cx - R * 2.1, cy - R * 2.1, R * 4.2, R * 4.2);

      ctx.globalAlpha = 1;
      ctx.drawImage(moon, cx - R, cy - R, R * 2, R * 2);

      // Night side. Many offset passes give a long, soft fall into shadow
      ctx.fillStyle = "#01010d";
      ctx.globalAlpha = 0.075;
      for (let i = 0; i < 48; i++) {
        ctx.fill(
          new Path2D(
            phasePath(cx, cy, R * 1.002, 0.5 + Math.max(0.5, m.phase - i * 0.004)),
          ),
        );
      }

      // Mint rim light down the dark side
      const rim = ctx.createLinearGradient(cx, cy - R, cx, cy + R);
      rim.addColorStop(0, "rgba(136, 249, 192, 0)");
      rim.addColorStop(0.3, "rgba(136, 249, 192, 1)");
      rim.addColorStop(0.75, "rgba(136, 249, 192, 0.8)");
      rim.addColorStop(1, "rgba(136, 249, 192, 0)");
      ctx.strokeStyle = rim;
      for (const [width, a] of [[R * 0.07, 0.1], [R * 0.03, 0.2], [2.2, 1]]) {
        ctx.lineWidth = width;
        ctx.globalAlpha = clamp(a * (0.8 + flash * 0.2) * g, 0, 1);
        ctx.beginPath();
        ctx.arc(cx, cy, R - width / 2, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }
    }

    function drawArcs(m, alpha) {
      ctx.save();
      ctx.translate(m.cx, m.cy);
      for (const pts of arcs) {
        trace(pts);
        strokeElectric(1.1, alpha * 0.85);
      }
      ctx.restore();
    }

    function drawBolts() {
      for (const b of bolts) {
        const grow = clamp(b.age / 0.09, 0, 1);
        const fade = 1 - smoothstep(0.12, BOLT_LIFE, b.age);
        for (const line of b.lines) {
          if (grow < line.from) continue;
          trace(line.pts, clamp((grow - line.from) / (1 - line.from || 1), 0, 1));
          strokeElectric(2.6 * line.width, fade);
        }
      }
    }

    function drawClouds(sprite, count, y, scale, speed, alpha) {
      const cw = Math.max(620, w * scale);
      const ch = cw * (320 / 900);
      const total = w + cw;
      for (let i = 0; i < count; i++) {
        const x = (((i / count) * total + time * speed) % total) - cw;
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.drawImage(sprite, x, y - ch / 2 + Math.sin(i * 2.4) * h * 0.03, cw, ch);
      }
    }

    function draw(progress, scrollY) {
      const m = moonAt(progress);
      const away = 1 - smoothstep(0.35, 0.75, progress); // the storm thins out up close
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      drawSky(m);
      drawStars(scrollY);
      drawMoon(m);
      if (away > 0) {
        drawArcs(m, away);
        const sink = progress * h * 0.9;
        drawClouds(farCloud, 6, h * 0.9 + sink, 0.6, 7, (0.6 + flash * 0.4) * away);
        drawBolts();
        drawClouds(nearCloud, 6, h * 1.0 + sink * 1.3, 0.7, 13, 0.95 * away);
      }
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const y = window.scrollY;

      // Past the hero the sections are opaque, so skip the work entirely
      if (y > HERO_RUNWAY_VH * h) {
        lastScroll = y;
        cleared = true;
        return;
      }
      if (cleared) {
        bolts = [];
        flash = 0;
        cleared = false;
      }

      const instant = dt > 0 ? (y - lastScroll) / dt : 0;
      lastScroll = y;
      velocity += (instant - velocity) * 0.12;
      time += dt;
      sinceStrike += dt;
      flash = Math.max(0, flash - dt * 2.4);
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;

      const progress = progressAt(y);
      const m = moonAt(progress);

      nextStrike -= dt * settingsRef.current.strikes;
      if (nextStrike <= 0) {
        if (progress < 0.5) strike(m);
        nextStrike = rand(...STRIKE_GAP);
      }
      arcTimer -= dt;
      if (arcTimer <= 0) {
        makeArcs(m);
        arcTimer = 0.11;
      }
      for (const b of bolts) b.age += dt;
      bolts = bolts.filter((b) => b.age < BOLT_LIFE);

      draw(progress, y);
    }

    // Reduced motion: one still picture with a bolt already in it
    function drawStill() {
      const m = moonAt(0);
      if (!bolts.length) {
        bolts = [makeBolt(w * 0.52, -20, w * 0.58, h * 0.88)];
        bolts[0].age = 0.1;
        makeArcs(m);
      }
      draw(0, 0);
    }

    function onPointerMove(e) {
      mouse.tx = (e.clientX / w - 0.5) * 2;
      mouse.ty = (e.clientY / h - 0.5) * 2;
    }

    // Click the sky to call down a strike
    function onClick(e) {
      const progress = progressAt(window.scrollY);
      if (progress > 0.4 || !e.target.closest?.(".hero-stage")) return;
      if (e.target.closest("a, button")) return;
      strike(moonAt(progress), e.clientX, e.clientY);
    }

    resize();
    if (reduceMotion) {
      drawStill();
      redrawRef.current = drawStill;
    } else {
      rafId = requestAnimationFrame(frame);
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("click", onClick);
    }

    const onResize = () => {
      resize();
      if (reduceMotion) drawStill();
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafId);
      redrawRef.current = null;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("click", onClick);
    };
  }, []);

  return <canvas ref={canvasRef} className="storm-canvas" aria-hidden="true" />;
}
