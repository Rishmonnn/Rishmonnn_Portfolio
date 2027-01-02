import { useEffect, useRef } from "react";
import scenes from "../art/scenes";

/*
 * Draws one of the scenes in src/art/scenes.js. It only runs while it is on
 * screen.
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
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.clearRect(0, 0, pw, ph);
      g.setTransform(unit, 0, 0, unit, pw / 2, ph / 2);
      g.lineCap = "round";
      draw(g, time, pw / 2 / unit, ph / 2 / unit);
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      time += dt;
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
