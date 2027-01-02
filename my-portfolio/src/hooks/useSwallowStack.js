import { useEffect, useRef } from "react";
import { clamp, hole, ramp, swallow } from "../cosmos/director";

/*
 * Posters that fill the screen, one behind the other. Scrolling makes the one
 * in front fall into the middle of the next one's artwork. The last has nothing
 * behind it but the real hole, so that is where it goes.
 *
 * Give the returned ref to the list. Pass anything that changes the posters.
 */
const HOLD = 0.3; // how much of a poster's turn it stays put

// How far you scroll per poster: --step in index.css
const stepOf = (stack) => (stack.offsetHeight - window.innerHeight) / stack.querySelectorAll(".slot").length;

/* Scrolls to where a poster fills the screen with nothing falling yet */
export function scrollToCard(slot) {
  const stack = slot.closest(".stack");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const from = still ? slot : stack;
  const turn = still ? 0 : [...stack.querySelectorAll(".slot")].indexOf(slot) * stepOf(stack);
  window.scrollTo({
    top: from.getBoundingClientRect().top + window.scrollY + turn + 1,
    behavior: "instant",
  });
}

export default function useSwallowStack(key) {
  const ref = useRef(null);

  useEffect(() => {
    const stack = ref.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const slots = [...stack.querySelectorAll(".slot")].map((el) => ({
      el,
      card: el.firstElementChild,
      art: el.querySelector(".card-art"),
      drawing: el.querySelector(".artwork"), // missing if you use a photo
      t: null,
    }));
    let raf = 0;
    let last = 0;
    let before = 0; // where the page was scrolled to

    function sink(i) {
      const next = slots[i + 1];
      if (!next) return hole;
      const b = next.art.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      // After a jump the posters are simply there or gone, nothing falls
      const jumped = !dt || Math.abs(window.scrollY - before) > window.innerHeight;
      before = window.scrollY;
      const ease = 1 - Math.pow(0.0008, dt);
      const turn = -stack.getBoundingClientRect().top / stepOf(stack);
      slots.forEach((slot, i) => {
        const to = clamp((turn - i - HOLD) / (1 - HOLD));
        if (slot.t === null || jumped) slot.t = to;
        else slot.t += (to - slot.t) * ease;
        if (Math.abs(to - slot.t) < 0.0008) slot.t = to;
      });
      const front = slots.findIndex(({ t }) => t < 1);
      slots.forEach((slot, i) => {
        const { t, card, drawing } = slot;
        const on = t > 0 && t < 1;
        card.style.willChange = on ? "transform" : "";
        card.style.pointerEvents = t > 0.25 ? "none" : "";
        if (drawing) {
          // Only draw what you can see: the one in front, and the next as it falls
          const seen = i === front || (front >= 0 && i === front + 1 && slots[front].t > 0);
          drawing.dataset.gone = seen ? "" : "yes";
          const above = slots[i - 1]?.t ?? 0;
          drawing.dataset.fall = above > 0 && above < 1 ? above.toFixed(3) : "0";
        }
        if (!on) {
          card.style.transform = "";
          card.style.borderRadius = "";
          card.style.opacity = t < 1 ? "" : 0;
          return;
        }
        const b = slot.el.getBoundingClientRect(); // the slot never moves with the poster
        const into = sink(i);
        // It resists, tips over, then goes all at once
        const pulled = Math.pow(t, 1.5);
        const tip = Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5);
        card.style.borderRadius = `${ramp(0, 0.12, t) * 40}px`;
        swallow(
          card,
          b.left + b.width / 2 - into.x,
          b.top + b.height / 2 - into.y,
          pulled,
          i % 2 ? -3.4 : 3.4,
          `rotateX(${tip * 38}deg) rotateY(${tip * (i % 2 ? 30 : -30)}deg)`,
        );
        card.style.opacity = 1 - ramp(0.9, 1, t);
      });
    }

    // Tabbing to a poster that isn't in front brings it there
    function onFocus(e) {
      const i = slots.findIndex(({ el }) => el.contains(e.target));
      const front = slots.findIndex(({ t }) => t < 1);
      if (i < 0 || (i === front && slots[i].t < 0.1)) return;
      scrollToCard(slots[i].el);
    }
    stack.addEventListener("focusin", onFocus);

    const view = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        last = 0;
        if (entry.isIntersecting) raf = requestAnimationFrame(frame);
      },
      { rootMargin: "60% 0px" },
    );
    view.observe(stack);

    return () => {
      cancelAnimationFrame(raf);
      view.disconnect();
      stack.removeEventListener("focusin", onFocus);
      for (const { card, drawing } of slots) {
        card.removeAttribute("style");
        if (drawing) {
          delete drawing.dataset.fall;
          delete drawing.dataset.gone;
        }
      }
    };
  }, [key]);

  return ref;
}
