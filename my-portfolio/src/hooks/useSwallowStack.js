import { useEffect, useRef } from "react";
import { clamp, hole, ramp, swallow } from "../cosmos/director";

/* Scrolls to where a card is pinned with nothing falling yet */
export function scrollToCard(slot) {
  const stack = slot.parentElement;
  const slots = [...stack.children];
  const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
  const above = slots.slice(0, slots.indexOf(slot)).reduce((sum, el) => sum + el.offsetHeight + gap, 0);
  const pinned = parseFloat(getComputedStyle(slot).top);
  window.scrollTo({
    top: stack.getBoundingClientRect().top + window.scrollY + above - pinned,
    behavior: "instant",
  });
}

/*
 * Cards pin one after the other. As the next one comes up, the one on screen
 * falls into the middle of its artwork. The last card has nothing after it,
 * so it falls off the page into the real hole behind.
 *
 * Give the returned ref to the list. Pass anything that changes the cards.
 */
export default function useSwallowStack(key) {
  const ref = useRef(null);

  useEffect(() => {
    const stack = ref.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const sheet = stack.closest(".sheet");
    const slots = [...stack.children].map((el) => ({
      el,
      card: el.firstElementChild,
      art: el.querySelector(".card-art"),
      drawing: el.querySelector(".artwork"), // missing if you use a photo
      t: null,
    }));
    let raf = 0;
    let last = 0;
    let before = 0; // where the page was scrolled to

    function goal(i, vh) {
      const next = slots[i + 1];
      if (next) {
        // 0 while the next card is still low on the screen, 1 as it pins
        const top = next.el.getBoundingClientRect().top;
        const pinned = parseFloat(getComputedStyle(next.el).top);
        return clamp((vh * 0.84 - top) / (vh * 0.84 - pinned - vh * 0.08));
      }
      const edge = sheet.getBoundingClientRect().bottom;
      return clamp((vh * 0.86 - edge) / (vh * 0.5));
    }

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
      const vh = window.innerHeight;
      // After a jump the cards are simply there or gone, nothing falls
      const jumped = !dt || Math.abs(window.scrollY - before) > vh;
      before = window.scrollY;
      const ease = 1 - Math.pow(0.0008, dt);
      slots.forEach((slot, i) => {
        const to = goal(i, vh);
        if (slot.t === null || jumped) slot.t = to;
        else slot.t += (to - slot.t) * ease;
        if (Math.abs(to - slot.t) < 0.0008) slot.t = to;
        const { t, card } = slot;

        const on = t > 0 && t < 1;
        card.style.willChange = on ? "transform" : "";
        card.style.pointerEvents = t > 0.25 ? "none" : "";
        const below = slots[i + 1]?.drawing;
        if (below) below.dataset.fall = on ? t.toFixed(3) : "0";
        if (slot.drawing) slot.drawing.dataset.gone = t < 1 ? "" : "yes";
        if (!on) {
          card.style.transform = "";
          card.style.opacity = t < 1 ? "" : 0;
          return;
        }
        const b = slot.el.getBoundingClientRect(); // the slot never moves with the card
        const to2 = sink(i);
        // It resists, tips over, then goes all at once
        const pulled = Math.pow(t, 1.5);
        const tip = Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5);
        swallow(
          card,
          b.left + b.width / 2 - to2.x,
          b.top + b.height / 2 - to2.y,
          pulled,
          i % 2 ? -3.4 : 3.4,
          `rotateX(${tip * 38}deg) rotateY(${tip * (i % 2 ? 30 : -30)}deg)`,
        );
        card.style.opacity = 1 - ramp(0.9, 1, t);
      });
    }

    // Tabbing back to a swallowed card brings it out again
    function onFocus(e) {
      const i = slots.findIndex(({ el }) => el.contains(e.target));
      if (i < 0 || slots[i].t < 0.1) return;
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
