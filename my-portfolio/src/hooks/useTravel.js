import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import projects from "../data/projects";
import { swallow } from "../cosmos/director";
import { travel } from "../cosmos/trip";
import { scrollToCard } from "./useCardSlide";

/*
 * Every link inside the site goes through the hole: #about jumps to a section,
 * #work/some-project opens that project full screen. Each has its own address,
 * so Back, Forward and shared links work.
 */
const PROJECT = "#work/";
const find = (hash) =>
  (hash.startsWith(PROJECT) && projects.find((p) => p.slug === hash.slice(PROJECT.length))) || null;

const slotOf = (project) => document.getElementById(`card-${project.slug}`);

// The drawing on a card falls into its own middle as the hole opens there
function cardTrip(project) {
  const art = () => slotOf(project)?.querySelector(".card-art");
  return {
    spot() {
      const box = art();
      if (!box) return undefined;
      const b = box.getBoundingClientRect();
      const style = getComputedStyle(box); // where the middle of the drawing is
      const part = (name) => parseFloat(style.getPropertyValue(name)) || 0.5;
      return { x: b.left + b.width * part("--x"), y: b.top + b.height * part("--y") };
    },
    fall(k) {
      const drawing = art()?.querySelector(".artwork");
      if (!drawing) return;
      if (k > 0) swallow(drawing, 0, 0, Math.min(1, k * 1.5), 3.4);
      else {
        for (const name of ["transform", "opacity", "filter", "visibility"]) drawing.style.removeProperty(name);
      }
    },
  };
}

export default function useTravel() {
  const [project, setProject] = useState(() => find(window.location.hash));
  const [filter, setFilter] = useState("All");
  const wanted = useRef(project); // may still be on its way
  const shown = useRef(project);
  const openedFrom = useRef(null);
  const closing = useRef(false); // a second Esc must not go back twice

  const apply = useCallback(() => {
    const to = wanted.current;
    const before = shown.current;
    if (to === before) return;
    shown.current = to;
    flushSync(() => {
      setProject(to);
      // The card you come back to may be filtered out
      if (!to && !slotOf(before)) setFilter("All");
    });
    if (to) return;
    // Back to the card of the project you were reading
    const slot = slotOf(before);
    if (before !== openedFrom.current) scrollToCard(slot);
    slot.querySelector(".card-open").focus({ preventScroll: true });
  }, []);

  const head = useCallback((to) => {
    if (to === wanted.current) return;
    const from = shown.current;
    wanted.current = to;
    const leaving = !from && to && cardTrip(to);
    const back = from && !to && cardTrip(from);
    travel({
      jump: apply,
      from: leaving ? leaving.spot : undefined,
      leave: leaving ? leaving.fall : undefined,
      to: back ? back.spot : undefined,
      arrive: back ? back.fall : undefined,
    });
  }, [apply]);

  const close = useCallback(() => {
    if (!wanted.current || closing.current) return;
    if (window.history.state?.project) {
      closing.current = true;
      window.history.back(); // onPop does the rest
    } else {
      window.history.replaceState(null, "", "#projects");
      head(null);
    }
  }, [head]);

  useEffect(() => {
    // Arriving straight at a project: have its card ready behind it
    if (shown.current) scrollToCard(slotOf(shown.current));

    function onClick(e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const hash = e.target.closest?.('a[href^="#"]')?.getAttribute("href");
      if (!hash) return;
      const to = find(hash);
      if (to) {
        e.preventDefault();
        if (to === wanted.current) return;
        // One step back always closes, however many projects you went through
        if (wanted.current) window.history.replaceState(window.history.state, "", hash);
        else {
          openedFrom.current = to;
          window.history.pushState({ project: true }, "", hash);
        }
        head(to);
        return;
      }
      const section = document.getElementById(hash.slice(1));
      if (!section) return;
      e.preventDefault();
      if (window.location.hash !== hash) window.history.pushState(null, "", hash);
      const land = (behavior) => {
        const top = section.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top, behavior });
        section.tabIndex = -1; // so Tab carries on from here
        section.focus({ preventScroll: true });
      };
      // No need for a trip if it is right there
      if (Math.abs(section.getBoundingClientRect().top) < window.innerHeight) land("auto");
      else travel({ jump: () => land("instant") });
    }
    const onPop = () => {
      closing.current = false;
      head(find(window.location.hash));
    };

    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPop);
    };
  }, [head]);

  return { project, filter, setFilter, close };
}
