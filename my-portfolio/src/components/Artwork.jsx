import { useEffect, useRef } from "react";
import scenes from "../art/scenes";

/*
 * Draws one of the scenes in src/art/scenes.js. It only runs while it is on
 * screen. Projects.jsx sets data-fall (0 to 1) as something drops into the
 * middle, which makes everything spin up and the mouth light up.
 */
export default function Artwork({ kind, still = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas.getContext("2d");
    const draw = (scenes[kind] ?? scenes.windows)();
    const frozen =
      still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let time = 20;
    let last = 0;
    let raf = 0;

    function paint() {
      // offset sizes ignore the tilt and shrink of a falling card
      const [w, h] = [canvas.offsetWidth, canvas.offsetHeight];
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, w > 800 ? 1.5 : 2);
      const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      const unit = Math.min(pw, ph) / 2;
      const fall = Number(canvas.dataset.fall) || 0;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.clearRect(0, 0, pw, ph);
      g.setTransform(unit, 0, 0, unit, pw / 2, ph / 2);
      g.lineCap = "round";
      draw(g, time, pw / 2 / unit, ph / 2 / unit);

      const lit = Math.sin(Math.min(fall, 1) * Math.PI) * 0.9;
      if (lit > 0.01) {
        const glow = g.createRadialGradient(0, 0, 0, 0, 0, 0.75);
        glow.addColorStop(0, "rgba(255, 255, 255, 1)");
        glow.addColorStop(0.3, "rgba(214, 200, 255, 0.55)");
        glow.addColorStop(1, "rgba(173, 148, 255, 0)");
        g.globalAlpha = lit;
        g.fillStyle = glow;
        g.fillRect(-1, -1, 2, 2);
      }
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      if (canvas.dataset.gone) return; // swallowed, nobody can see it
      time += dt * (1 + 5 * (Number(canvas.dataset.fall) || 0));
      paint();
    }

    const resize = new ResizeObserver(paint);
    resize.observe(canvas);
    const view = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (entry.isIntersecting) raf = requestAnimationFrame(frame);
    });
    if (!frozen) view.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      view.disconnect();
    };
  }, [kind, still]);

  return <canvas className="artwork" ref={ref} aria-hidden="true" />;
}
