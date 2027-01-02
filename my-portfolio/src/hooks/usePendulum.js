import { useEffect } from "react";

/*
 * Hangs an element from the top of its strap. It swings when it comes into
 * view, when the page moves, and when you pull it with the mouse or a finger.
 * onTap is called for a press that didn't turn into a pull.
 */
const PULL = 26; // how hard it wants to hang straight. Higher swings faster
const REST = 1.5; // how soon it comes to rest
const MOST = 0.42; // radians

export default function usePendulum(ref, onTap) {
  useEffect(() => {
    const el = ref.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let angle = 0;
    let speed = 0;
    let held = null; // where the pull started
    let moved = false;
    let raf = 0;
    let last = 0;
    let y = window.scrollY;
    let met = false;

    const put = () => (el.style.transform = `rotate(${angle}rad)`);

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min((now - last) / 1000, 0.033) : 0;
      last = now;
      const scrolled = Math.max(-60, Math.min(60, window.scrollY - y));
      y = window.scrollY;
      if (held) return;
      speed += scrolled * 0.0016;
      speed += (-PULL * Math.sin(angle) - REST * speed) * dt;
      angle = Math.max(-MOST, Math.min(MOST, angle + speed * dt));
      put();
    }

    const at = (e) => {
      const b = el.parentElement.getBoundingClientRect();
      return Math.atan2(b.left + b.width / 2 - e.clientX, Math.max(e.clientY - b.top, 80));
    };
    function down(e) {
      if (e.button || e.target.closest("a, button")) return;
      held = { x: e.clientX, y: e.clientY, from: at(e) - angle, when: e.timeStamp, angle };
      moved = false;
    }
    function move(e) {
      if (!held) return;
      if (!moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 7) return;
      moved = true;
      if (still) return;
      const to = Math.max(-MOST, Math.min(MOST, at(e) - held.from));
      const passed = Math.max((e.timeStamp - held.when) / 1000, 0.008);
      speed = speed * 0.5 + Math.max(-4, Math.min(4, (to - held.angle) / passed)) * 0.5;
      held.when = e.timeStamp;
      held.angle = angle = to;
      put();
    }
    function up(e) {
      if (!held) return;
      held = null;
      if (!moved && e.type === "pointerup") onTap();
    }

    const view = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = 0;
      y = window.scrollY;
      if (!entry.isIntersecting || still) return;
      if (!met) {
        met = true;
        speed = 0.8; // dropped in
      }
      raf = requestAnimationFrame(frame);
    });
    view.observe(el);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      view.disconnect();
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [ref, onTap]);
}
