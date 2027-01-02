import { useEffect, useRef } from "react";
import scenes from "../art/scenes";

/*
 * Draws one of the scenes in src/art/scenes.js. It only runs while it is on
 * screen. --x and --y in the CSS say where its middle goes in the
 * box around it, 0.5 is the centre.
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
    let [fx, fy] = [0.5, 0.5];

    function place() {
      const box = canvas.parentElement;
      const style = getComputedStyle(box);
      const part = (name) => parseFloat(style.getPropertyValue(name)) || 0.5;
      // The canvas can be wider than its box, so there is some to spare as it drifts
      fx = (box.clientWidth * part("--x") - canvas.offsetLeft) / canvas.offsetWidth || 0.5;
      fy = part("--y");
      canvas.style.transformOrigin = `${fx * 100}% ${fy * 100}%`;
      paint();
    }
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
      g.setTransform(unit, 0, 0, unit, pw * fx, ph * fy);
      g.lineCap = "round";
      // Far enough to reach the edge on its longer side
      draw(g, time, (pw * Math.max(fx, 1 - fx)) / unit, (ph * Math.max(fy, 1 - fy)) / unit);
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      time += dt;
      paint();
    }

    const resize = new ResizeObserver(place);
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
