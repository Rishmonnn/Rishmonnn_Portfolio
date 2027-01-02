import { useEffect, useRef } from "react";
import { clamp } from "../cosmos/director";

/*
 * The section holds still while you scroll, and the cards slide past sideways.
 * You can also drag or swipe them: that scrolls the page for you, so both ways
 * always agree on where you are.
 *
 * Give the returned ref to the section. Pass anything that changes the cards.
 */
const HOLD = 0.1; // screens before the first card moves and after the last one stops
const stillMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// How far the cards go, and how far you scroll for it (--step in index.css)
function measure(section) {
  const track = section.querySelector(".track");
  const slots = [...track.querySelectorAll(".slot")];
  const first = slots[0].offsetLeft;
  const last = slots[slots.length - 1];
  const gutter = parseFloat(getComputedStyle(track).paddingLeft);
  const span = Math.max(last.offsetLeft + last.offsetWidth + gutter - track.offsetWidth, 0);
  const hold = window.innerHeight * HOLD;
  const run = Math.max(section.offsetHeight - window.innerHeight - hold * 2, 1);
  // Where each card comes to rest, as part of the way
  const rest = slots.map((s) => (span ? clamp((s.offsetLeft - first) / span) : 0));
  return { track, slots, span, hold, run, rest, gutter };
}

const topOf = (section) => section.getBoundingClientRect().top + window.scrollY;
const scrollFor = (section, m, part) =>
  topOf(section) + (part > 0 ? m.hold + part * m.run : 0);

/* Scrolls to where a card is the one in front */
export function scrollToCard(slot) {
  const section = slot.closest(".work");
  const m = measure(section);
  const i = m.slots.indexOf(slot);
  const still = stillMotion();
  if (still) m.track.scrollLeft = slot.offsetLeft - m.gutter;
  window.scrollTo({
    top: still ? topOf(section) : scrollFor(section, m, m.rest[i]),
    behavior: "instant",
  });
}

export default function useCardSlide(key) {
  const ref = useRef(null);

  useEffect(() => {
    if (stillMotion()) return; // a plain sideways list, see index.css
    const section = ref.current;
    let m = measure(section);
    let at = null; // how far along the cards are, 0 to 1
    let raf = 0;
    let last = 0;
    let before = 0; // where the page was scrolled to
    let held = null; // a drag
    let dragged = false;

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const jumped = !dt || Math.abs(window.scrollY - before) > window.innerHeight;
      before = window.scrollY;
      const to = clamp((-section.getBoundingClientRect().top - m.hold) / m.run);
      if (at === null || jumped) at = to;
      else at += (to - at) * (1 - Math.pow(held ? 1e-9 : 0.0008, dt));
      if (Math.abs(to - at) < 0.0002) at = to;

      const x = at * m.span;
      m.track.style.transform = `translate3d(${-x}px, 0, 0)`;
      for (const slot of m.slots) {
        // The drawing moves a little slower than its card, so it looks deep
        const off = (slot.offsetLeft - m.gutter - x) / slot.offsetWidth;
        slot.style.setProperty("--drift", clamp(off, -1, 1.2).toFixed(4));
        // 0 in front, 1 or more still waiting on the right, below 0 on its way out
        const d = clamp(off, -1, 1);
        // The last ones have nowhere further to go, so they straighten too
        const lean = Math.max(d, 0) * (1 - Math.max(0, at - 0.85) / 0.15);
        slot.firstElementChild.style.transform =
          d < 0
            ? `scale(${1 + d * 0.1})`
            : `translateY(${lean * 1.6}rem) rotate(${lean * 2.4}deg)`;
      }
    }

    function down(e) {
      dragged = false;
      if (e.button || !m.span) return;
      held = { x: e.clientX, y: window.scrollY, id: e.pointerId };
    }
    function move(e) {
      if (!held || e.pointerId !== held.id) return;
      const dx = e.clientX - held.x;
      if (!dragged) {
        if (Math.abs(dx) < 8) return;
        dragged = true;
        m.track.setPointerCapture(held.id);
      }
      // Stays inside the section, a drag never scrolls you out of it
      const part = clamp((held.y - topOf(section) - m.hold - (dx * m.run) / m.span) / m.run);
      window.scrollTo({ top: scrollFor(section, m, part), behavior: "instant" });
    }
    function up(e) {
      if (!held || e.pointerId !== held.id) return;
      const dx = e.clientX - held.x;
      held = null;
      if (!dragged || e.type !== "pointerup") return;
      // On to the next card in the direction you threw it
      const now = clamp((window.scrollY - topOf(section) - m.hold) / m.run);
      const part =
        dx < 0
          ? (m.rest.find((r) => r > now - 0.02) ?? 1)
          : (m.rest.findLast((r) => r < now + 0.02) ?? 0);
      window.scrollTo({ top: scrollFor(section, m, part), behavior: "smooth" });
    }
    // Letting go over a card is not a click on it
    function click(e) {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    }
    const noGhost = (e) => e.preventDefault();

    // Tabbing to a card brings it to the front
    function onFocus(e) {
      if (!e.target.matches(":focus-visible")) return;
      const { left, right } = e.target.getBoundingClientRect();
      if (left >= 0 && right <= window.innerWidth) return; // you can see it already
      scrollToCard(e.target.closest(".slot"));
    }

    const track = m.track;
    const size = new ResizeObserver(() => (m = measure(section)));
    size.observe(section);
    size.observe(track);
    const view = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (entry.isIntersecting) raf = requestAnimationFrame(frame);
    });
    view.observe(section);
    track.addEventListener("pointerdown", down);
    track.addEventListener("pointermove", move);
    track.addEventListener("pointerup", up);
    track.addEventListener("pointercancel", up);
    track.addEventListener("click", click, true);
    track.addEventListener("dragstart", noGhost);
    track.addEventListener("focusin", onFocus);

    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      view.disconnect();
      track.removeEventListener("pointerdown", down);
      track.removeEventListener("pointermove", move);
      track.removeEventListener("pointerup", up);
      track.removeEventListener("pointercancel", up);
      track.removeEventListener("click", click, true);
      track.removeEventListener("dragstart", noGhost);
      track.removeEventListener("focusin", onFocus);
      track.style.transform = "";
      for (const slot of m.slots) {
        slot.firstElementChild.style.transform = "";
        slot.style.removeProperty("--drift");
      }
    };
  }, [key]);

  return ref;
}
