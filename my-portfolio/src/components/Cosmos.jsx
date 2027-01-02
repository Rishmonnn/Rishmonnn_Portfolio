import { useEffect, useRef } from "react";
import { createEngine } from "../cosmos/engine";
import {
  ENTER,
  INTRO,
  clamp,
  corePoint,
  deepShot,
  follow,
  hole,
  introShot,
  introWord,
  journeyShot,
  lerp,
  ramp,
  swallow,
} from "../cosmos/director";
import { JOURNEY_VH, SPIN } from "../config";
import Profile from "./Profile";

const HEADLINE = [
  ["Richmond", "Ajias", "builds"],
  ["hardware", "and", "the", "software"],
  ["that", "makes", "it", "think."],
];

const ZOOM = 1.5;

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/*
 * The fixed layer behind the page. Sections slide over it like sheets of
 * paper; wherever there is no sheet, you see this.
 */
export default function Cosmos() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const profileRef = useRef(null);
  const veilRef = useRef(null);

  useEffect(() => {
    const stage = stageRef.current;
    const profile = profileRef.current;
    const veil = veilRef.current;
    const still = reducedMotion();
    const words = [...stage.querySelectorAll("[data-word]")];
    const title = stage.querySelector(".hero-title");
    const headline = title.querySelector("h1");
    const hint = title.querySelector("p");
    const journey = document.getElementById("home");
    const deep = document.getElementById("experience");
    const loop = document.getElementById("loop");

    let engine = null;
    try {
      const small = window.innerWidth < 768;
      engine = createEngine(canvasRef.current, small ? 4200 : 10000, small ? 20000 : 64000);
    } catch (error) {
      console.warn("The background could not start:", error);
    }

    let w = 1;
    let h = 1;
    let portrait = false;
    let marks = { journey: 1, deepTop: 0, deepEnd: 0, loopTop: 0, loopEnd: 1 };
    let rest = [];
    let y = window.scrollY; // smoothed scroll position
    let shown = null; // how far along the journey the picture is
    let flow = Math.random();
    let rot = 0;
    let last = performance.now();
    let raf = 0;
    // Seconds into the entrance. Skipped when you arrive further down the page
    let intro = still || window.scrollY > 40 || window.location.hash ? INTRO.end : 0;
    let fontsReady = false;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    function measure() {
      w = stage.clientWidth;
      h = stage.clientHeight;
      portrait = w < 768 || w < h;
      engine?.resize(w, h);
      const top = (el) => el.getBoundingClientRect().top + window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      marks = {
        journey: Math.max(journey.offsetHeight - h, 1),
        deepTop: top(deep) - h,
        deepEnd: top(deep) + deep.offsetHeight,
        loopTop: loop?.offsetHeight ? top(loop) : Infinity,
        loopEnd: max,
      };
      for (const el of [title, ...words]) el.style.transform = "";
      rest = words.map((el) => {
        const b = el.getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      });
      const b = headline.getBoundingClientRect();
      title.style.transformOrigin = `50% ${b.top + b.height / 2}px`;
    }

    const inLoopRange = () => marks.loopTop < Infinity;

    function render(dt) {
      const q = inLoopRange() ? clamp((y - marks.loopTop) / (marks.loopEnd - marks.loopTop)) : 0;
      const inLoop = y > marks.loopTop - h;
      const inDeep = y > marks.deepTop && y < marks.deepEnd;
      const inJourney = y < marks.journey + h;
      const visible = inJourney || inDeep || inLoop;
      stage.style.visibility = visible ? "visible" : "hidden";
      // Without motion it is two still pictures: the hole, then the portrait
      const reached = still ? Number(y > h / 2) : clamp(y / marks.journey);
      // The end of the loop is the start of the journey
      if (inLoop) shown = 0;
      else if (still || !inJourney || shown === null) shown = reached;
      else shown = follow(shown, reached, dt);
      const p = shown;
      if (!visible) return; // covered by paper, nothing to draw

      const entering = intro < INTRO.end;
      // One steady turn, whatever the page is doing
      flow = (flow + dt * 0.0045 * SPIN) % 1;
      rot += dt * 0.03 * SPIN;

      // journeyShot(0) is both the top of the page and the end of the loop
      let shot = inDeep
        ? deepShot(clamp((y - marks.deepTop) / (marks.deepEnd - marks.deepTop)))
        : journeyShot(inLoop ? 0 : p, portrait);
      if (entering) shot = introShot(shot, intro);
      shot.x += mouse.x * 0.02;
      shot.y -= mouse.y * 0.02;
      const core = corePoint(shot, ZOOM, w / h);
      const arrived = !inDeep && !inLoop && p >= ENTER;
      if (!arrived) engine?.draw({ ...shot, ...core, flow, rot, zoom: ZOOM });

      const cx = ((core.coreX + 1) / 2) * w;
      const cy = ((1 - core.coreY) / 2) * h;
      hole.x = cx;
      hole.y = cy;

      // You fly through the headline on the way in: it doubles in size every
      // quarter of a screen. At the end of the page the hole throws it back out
      const eaten = inDeep ? 1 : inLoop ? 1 - ramp(0.45, 0.97, q) : 0;
      const passed = inLoop ? 0 : p * JOURNEY_VH;
      const readable = eaten < 1 && passed < 1.05;
      title.style.visibility = readable ? "visible" : "hidden";
      if (readable) {
        title.style.transform = passed > 0 ? `scale(${Math.exp(passed * 2.5)})` : "";
        title.style.opacity = 1 - ramp(0.3, 1.05, passed);
        const reach = Math.hypot(w, h) * 0.6;
        words.forEach((el, i) => {
          const dx = rest[i].x - cx;
          const dy = rest[i].y - cy;
          const wait = clamp(Math.hypot(dx, dy) / reach) * 0.45; // nearest goes first
          const t = clamp((eaten - wait) / 0.55);
          const scrolled = t * t * (3 - 2 * t);
          swallow(el, dx, dy, entering ? Math.max(scrolled, introWord(i, intro)) : scrolled, 2.6);
        });
        if (passed > 0) hint.style.opacity = 1 - ramp(0, 0.2, passed);
      }

      // The light clears, and there you are
      profile.style.visibility = arrived ? "inherit" : "hidden"; // hidden with the stage
      const clearing = clamp((p - ENTER) / 0.13);
      veil.style.opacity = arrived ? (1 - clearing) ** 1.4 : 0;
      if (arrived) {
        // White over black would be grey, so the light turns lilac as it thins
        const [r, g] = [lerp(255, 126, ramp(0, 0.5, clearing)), lerp(255, 82, ramp(0, 0.5, clearing))];
        veil.style.background = `rgb(${r}, ${g}, 255)`;
        profile.style.setProperty("--in", ramp(ENTER, 0.86, p));
        profile.style.setProperty("--mx", still ? 0 : mouse.x);
        profile.style.setProperty("--my", still ? 0 : mouse.y);
      }

      // The hole opening in the last sheet
      if (loop && inLoop) {
        const r = lerpRadius(q, w, h, portrait);
        loop.style.setProperty("--x", `${cx}px`);
        loop.style.setProperty("--y", `${cy}px`);
        loop.style.setProperty("--r", `${r}px`);
        loop.style.setProperty("--hint", String(1 - ramp(0.05, 0.3, q)));
      }
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const target = window.scrollY;
      y += (target - y) * (1 - Math.pow(0.0015, dt));
      if (Math.abs(target - y) < 0.4) y = target;
      // Wait for the font, or the words would land in the wrong places
      if (intro < INTRO.end && (fontsReady || intro < INTRO.first - 0.1)) intro += dt;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      render(dt);

      // Fully swallowed: this frame and the top of the page look the same,
      // so stepping back to the top is invisible and the page never ends.
      if (marks.loopEnd > marks.loopTop && y >= marks.loopEnd - 1.5 && target >= marks.loopEnd - 1.5) {
        window.scrollTo({ top: 0, behavior: "instant" });
        y = 0;
      }
    }

    function onPointer(e) {
      mouse.tx = (e.clientX / w - 0.5) * 2;
      mouse.ty = (e.clientY / h - 0.5) * 2;
    }

    function paintStill() {
      y = window.scrollY;
      render(0);
    }

    const onLayout = () => {
      measure();
      if (still) paintStill();
      else render(0); // resizing clears the canvas, so redraw before it shows
    };
    measure();
    const observer = new ResizeObserver(onLayout);
    observer.observe(document.body);
    observer.observe(stage);
    const ready = () => {
      if (fontsReady) return;
      fontsReady = true;
      onLayout();
    };
    document.fonts?.ready.then(ready);
    const giveUp = setTimeout(ready, 1500);

    if (still) {
      paintStill();
      window.addEventListener("scroll", paintStill, { passive: true });
    } else {
      raf = requestAnimationFrame(frame);
      window.addEventListener("pointermove", onPointer, { passive: true });
    }

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(giveUp);
      observer.disconnect();
      window.removeEventListener("scroll", paintStill);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <div className="cosmos" ref={stageRef}>
      <canvas ref={canvasRef} aria-hidden="true" />

      <div className="hero-title">
        <h1 aria-label="Richmond Ajias builds hardware and the software that makes it think.">
          {HEADLINE.map((line) => (
            <span className="line" key={line[0]} aria-hidden="true">
              {line.map((word) => (
                <span data-word key={word}>
                  {word}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <p data-word>Scroll to fall in</p>
      </div>

      <Profile ref={profileRef} />
      <div className="veil" ref={veilRef} />
    </div>
  );
}

// Starts as a small hole in the page, then takes all of it
function lerpRadius(q, w, h, portrait) {
  const small = Math.min(w, h) * (portrait ? 0.2 : 0.15);
  const t = ramp(0.05, 0.8, q);
  return small + Math.pow(t, 2.2) * Math.hypot(w, h) * 1.1;
}
