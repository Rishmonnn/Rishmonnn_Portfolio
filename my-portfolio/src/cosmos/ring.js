/*
 * The dust around the portrait. It circles the picture on a wide tilted disc,
 * half of it passing behind and half in front, so it takes two canvases.
 */
const TILT = 0.2; // how far you look down on it
const ROLL = -0.14;
const TINTS = ["255, 255, 255", "180, 220, 255", "111, 188, 255"];

// A soft round dot in each tint, drawn once and stamped everywhere
function dot(tint) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const c = canvas.getContext("2d");
  const soft = c.createRadialGradient(24, 24, 0, 24, 24, 24);
  soft.addColorStop(0, `rgba(${tint}, 1)`);
  soft.addColorStop(0.35, `rgba(${tint}, 0.75)`);
  soft.addColorStop(1, `rgba(${tint}, 0)`);
  c.fillStyle = soft;
  c.fillRect(0, 0, 48, 48);
  return canvas;
}

export function createRing(back, front, count) {
  const layers = [back, front].map((canvas) => canvas.getContext("2d"));
  const dots = TINTS.map(dot);
  const grains = Array.from({ length: count }, (_, i) => {
    const tint = Math.floor(Math.random() * TINTS.length);
    const trail = i % 5 === 0; // the rest are specks
    return {
      angle: Math.random() * Math.PI * 2,
      r: 0.55 + 1.5 * Math.random() ** 1.3,
      height: (Math.random() + Math.random() - 1) * (trail ? 0.1 : 0.42),
      long: trail ? 0.1 + Math.random() * 0.3 : 0,
      light: trail ? 0.08 + 0.3 * Math.random() ** 2 : 0.25 + 0.7 * Math.random(),
      // now and then a big one close to you, out of focus
      size: 1.1 + 2 * Math.random() ** 3 + (i % 23 === 0 ? 5 + Math.random() * 7 : 0),
      tint,
    };
  });
  let w = 1;
  let h = 1;
  let middle = { x: 0, y: 0, size: 1 };

  const at = (grain, angle) => {
    const near = Math.sin(angle); // 1 closest to you, -1 furthest away
    const zoom = 1 / (1 - near * grain.r * 0.2);
    const x = Math.cos(angle) * grain.r * zoom;
    const y = (near * grain.r * TILT + grain.height) * zoom;
    return [
      middle.x + (x * Math.cos(ROLL) - y * Math.sin(ROLL)) * middle.size,
      middle.y + (x * Math.sin(ROLL) + y * Math.cos(ROLL)) * middle.size,
      zoom,
    ];
  };

  return {
    // figure is the box of the picture on screen
    resize(width, height, figure) {
      w = width;
      h = height;
      middle = {
        x: figure.x + figure.width * 0.5,
        y: figure.y + figure.height * (w < h ? 0.42 : 0.55),
        size: figure.width * 0.86,
      };
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      for (const c of layers) {
        c.canvas.width = Math.round(w * dpr);
        c.canvas.height = Math.round(h * dpr);
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.lineCap = "round";
      }
    },
    draw(turn, strength) {
      for (const c of layers) c.clearRect(0, 0, w, h);
      if (strength <= 0) return;
      for (const grain of grains) {
        const head = grain.angle + turn / grain.r ** 1.5; // closer in goes round faster
        const c = layers[Math.sin(head) > 0 ? 1 : 0];
        if (!grain.long) {
          const [x, y, zoom] = at(grain, head);
          const size = grain.size * zoom;
          // The bigger it looks, the fainter
          c.globalAlpha = (grain.light * strength) / (1 + (size / 7) ** 2);
          c.drawImage(dots[grain.tint], x - size, y - size, size * 2, size * 2);
          continue;
        }
        let [x, y] = at(grain, head - grain.long);
        c.strokeStyle = `rgb(${TINTS[grain.tint]})`;
        for (let i = 1; i <= 4; i++) {
          const [nx, ny, zoom] = at(grain, head - grain.long * (1 - i / 4));
          c.globalAlpha = grain.light * strength * (i / 4) ** 1.6;
          c.lineWidth = 0.9 * zoom;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(nx, ny);
          c.stroke();
          x = nx;
          y = ny;
        }
      }
    },
  };
}
