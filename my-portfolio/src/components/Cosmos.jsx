import { useEffect, useRef } from "react";
import { createEngine } from "../cosmos/engine";
import { createRing } from "../cosmos/ring";
import {
  ENTER,
  INTRO,
  RINGS,
  TRIP,
  nightAt,
  ZOOM,
  clamp,
  corePoint,
  deepShot,
  follow,
  hole,
  introShot,
  introWord,
  journeyShot,
  lerp,
  onDisc,
  ramp,
  swallow,
} from "../cosmos/director";
import { advance, createPortal, trip, tripPoint } from "../cosmos/trip";
import { createPace } from "../cosmos/pace";
import site from "../data/site";
import { HOLD_VH, JOURNEY_VH, SPIN } from "../config";
import Profile from "./Profile";

const HEADLINE = [
  ["Richmond", "Ajias", "builds"],
  ["hardware", "and", "the", "software"],
  ["that", "makes", "it", "think."],
];

// Which eighth of the circle each skill sits in, in the order of
// data/skills.js. Of all the orders, this one leaves the most room between
// the words on every screen size.
const SEATS = [0, 4, 3, 2, 6, 1, 5, 7];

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
    const sheets = document.querySelector(".sheets");
    const portal = createPortal(document.querySelector(".portal"));
    const journey = document.getElementById("home");
    const deep = document.getElementById("experience");
    const about = document.getElementById("about");
    const loop = document.getElementById("loop");
    const letters = [...loop.querySelectorAll("[data-letter]")];
    const orbit = deep.querySelector(".orbit");
    const skills = [...orbit.querySelectorAll("[data-skill]")];
    const log = deep.querySelector(".log");
    const behind = stage.querySelector(".deep-title");
    const figure = profile.querySelector(".profile-photo");
    const ring = createRing(...profile.querySelectorAll("[data-ring]"), window.innerWidth < 768 ? 220 : 560);

    let engine = null;
    try {
      const small = window.innerWidth < 768;
      engine = createEngine(canvasRef.current, small ? 4200 : 10000, small ? 20000 : 64000);
    } catch (error) {
      console.warn("The background could not start:", error);
    }

    // Fewer trails on a device that can't keep up
    const look = createPace((level) => {
      engine.ease(level);
      engine.resize(w, h);
    });
    let night = 0;

    let w = 1;
    let h = 1;
    let portrait = false;
    let marks = { journey: 1, about: 1, aboutEnd: 2, deepTop: 0, deepEnd: 0, loopTop: 0, loopEnd: 1 };
    let rest = [];
    let letterRest = [];
    let box = { x: 0, y: 0, width: 1, height: 1 }; // the portrait
    let y = window.scrollY; // smoothed scroll position
    let shown = null; // how far along the journey the picture is
    let flow = Math.random();
    let rot = 0;
    let round = 0.3; // how far the skills have gone round
    let pace = 1; // 0 while one of them is held
    const band = [0.5, 0, 0]; // the lit stream: how far out, which way, how bright
    let pulled = null; // the page a trip is pulling on
    let last = performance.now();
    let raf = 0;
    let drawn = false; // was the hole drawn in this picture
    // Seconds into the entrance. Skipped when you arrive further down the page
    let intro = still || window.scrollY > 40 || window.location.hash ? INTRO.end : 0;
    let fontsReady = false;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    function measure() {
      w = stage.clientWidth;
      h = stage.clientHeight;
      portrait = w < 768 || w < h;
      engine?.resize(w, h);
      portal.resize(w, h);
      night = nightAt(site.timeZone);
      sheets.style.transform = "";
      const top = (el) => el.getBoundingClientRect().top + window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      marks = {
        journey: Math.max(journey.offsetHeight - h * (1 + HOLD_VH), 1),
        about: top(about) - h, // your bio starts coming up over the portrait
        aboutEnd: top(about) + about.offsetHeight,
        deepTop: top(deep) - h,
        deepEnd: top(deep) + deep.offsetHeight,
        loopTop: loop.offsetHeight ? top(loop) : Infinity,
        loopEnd: max,
      };
      for (const el of [title, ...words, ...letters]) el.style.transform = "";
      const sheet = loop.firstElementChild.getBoundingClientRect();
      letterRest = letters.map((el) => {
        const b = el.getBoundingClientRect();
        return { x: b.left + b.width / 2 - sheet.left, y: b.top + b.height / 2 - sheet.top };
      });
      box = { x: figure.offsetLeft, y: figure.offsetTop, width: figure.offsetWidth, height: figure.offsetHeight };
      ring.resize(w, h, box);
      rest = words.map((el) => {
        const b = el.getBoundingClientRect();
        return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      });
      const b = headline.getBoundingClientRect();
      title.style.transformOrigin = `50% ${b.top + b.height / 2}px`;
    }

    const inLoopRange = () => marks.loopTop < Infinity;

    function render(dt) {
      drawn = false;
      const q = inLoopRange() ? clamp((y - marks.loopTop) / (marks.loopEnd - marks.loopTop)) : 0;
      const inLoop = y > marks.loopTop - h;
      const inDeep = y > marks.deepTop && y < marks.deepEnd;
      const inJourney = y < marks.aboutEnd;
      const inView = inJourney || inDeep || inLoop;
      const visible = inView || trip.phase;
      stage.style.visibility = visible ? "visible" : "hidden";
      // Without motion it is two still pictures: the hole, then the portrait
      const reached = still ? Number(y > h / 2) : clamp(y / marks.journey);
      // The end of the loop is the start of the journey
      if (inLoop) shown = 0;
      else if (still || !inJourney || shown === null) shown = reached;
      else shown = follow(shown, reached, dt);
      const p = shown;
      if (!trip.phase) {
        portal.draw(); // put away
        release();
      }
      if (!visible) return; // covered by paper, nothing to draw

      const entering = intro < INTRO.end;
      // One steady turn, whatever the page is doing
      flow = (flow + dt * 0.0045 * SPIN) % 1;
      rot += dt * 0.03 * SPIN;

      // journeyShot(0) is both the top of the page and the end of the loop
      let shot;
      let field = null; // where the skills are on screen
      let arriving = 0;
      if (inDeep) {
        field = orbit.getBoundingClientRect();
        // Above the middle: the near side of the disc takes more room than the far side
        const middle = field.top + field.height * (portrait ? 0.42 : 0.4);
        arriving = ramp(1.2, 0.72, middle / h);
        const spot = { x: ((field.left + field.width / 2) / w) * 2 - 1, y: 1 - (2 * middle) / h };
        shot = deepShot(arriving, spot, portrait);
      } else shot = journeyShot(inLoop ? 0 : p, portrait);
      shot.zoom ??= ZOOM;
      if (entering) shot = introShot(shot, intro);
      shot.x += mouse.x * 0.02;
      shot.y -= mouse.y * 0.02;
      const arrived = inJourney && !inLoop && p >= ENTER;
      if (trip.phase) {
        // Always flying forwards, towards the hole and then out of it
        const fly = { ...TRIP, dist: TRIP.dist - 0.5 * (trip.phase === "in" ? trip.k : 2 - trip.k) };
        // The sections that show the hole already have a shot of their own
        const t = inView && !arrived ? ramp(0, 1, trip.k) : 1;
        shot = Object.fromEntries(Object.keys(fly).map((key) => [key, lerp(shot[key], fly[key], t)]));
      }
      const { zoom } = shot;
      const core = corePoint(shot, zoom, w / h);

      // Holding a skill lights up the stream it rides on
      const held = inDeep && orbit.dataset.held !== undefined ? Number(orbit.dataset.held) : -1;
      // On a short screen the height is what runs out
      const room = field && Math.min(field.width, field.height * (portrait ? 0.9 : 1.75));
      const reach = field ? (room * (portrait ? 0.42 : 0.36) * shot.dist * 2) / (zoom * h) : 1;
      if (held >= 0) {
        const r = reach * RINGS[skills[held].dataset.skill];
        band[0] += (r - band[0]) * (band[2] < 0.05 ? 1 : Math.min(1, dt * 9));
        band[1] = round + SEATS[held] * (Math.PI / 4);
      }
      // Above the skills, every job has a stream of its own: the latest the widest
      const job = inDeep && arriving < 0.3 && log.dataset.at !== undefined ? Number(log.dataset.at) : -1;
      if (held < 0 && job >= 0) {
        const r = 0.3 + 0.62 * (1 - job / Math.max(log.children.length - 1, 1));
        band[0] += (r - band[0]) * (band[2] < 0.05 ? 1 : Math.min(1, dt * 3));
      }
      band[2] += ((held >= 0 ? 1 : job >= 0 ? 0.6 : 0) - band[2]) * Math.min(1, dt * 6);
      drawn = Boolean(engine) && (!arrived || Boolean(trip.phase));
      if (!arrived || trip.phase) engine?.draw({ ...shot, ...core, flow, rot, band, night });

      const cx = ((core.coreX + 1) / 2) * w;
      const cy = ((1 - core.coreY) / 2) * h;
      hole.x = cx;
      hole.y = cy;
      const mouth = tripPoint(hole);
      if (trip.phase) {
        portal.draw(engine && canvasRef.current, mouth.x, mouth.y);
        pull(mouth);
      }

      // The skills ride the disc, at one steady pace unless you hold one
      if (inDeep) {
        pace += ((orbit.dataset.held === undefined ? 1 : 0) - pace) * Math.min(1, dt * 7);
        round += dt * 0.075 * SPIN * pace;
        skills.forEach((el, i) => {
          const r = reach * RINGS[el.dataset.skill];
          const at = onDisc({ ...shot, x: core.x, y: core.y }, zoom, w / h, r, round + SEATS[i] * (Math.PI / 4));
          const sx = ((at.x + 1) / 2) * w - field.left;
          const sy = ((1 - at.y) / 2) * h - field.top;
          const size = clamp(at.size, 0.72, 1.4);
          el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) scale(${size})`;
          el.style.opacity = ramp(0.35, 1, arriving) * clamp(at.size * 1.15 - 0.3, 0.8, 1);
          el.style.zIndex = Math.round(at.size * 100);
        });
      }

      // The giant title sits around the hole, behind everything that turns
      behind.style.visibility = inDeep && arriving > 0 && !trip.phase ? "visible" : "hidden";
      if (inDeep) {
        behind.style.opacity = ramp(0.2, 1, arriving);
        behind.style.transform = `translate(-50%, -50%) translate(${w / 2}px, ${cy}px)`;
      }

      // You fly through the headline on the way in: it doubles in size every
      // quarter of a screen. At the end of the page the hole throws it back out
      const eaten = inDeep ? 1 : inLoop ? 1 - ramp(0.45, 0.97, q) : trip.k;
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
      // However fast you scroll, your bio waits for the light to clear
      if (inJourney) about.style.opacity = arrived ? ramp(0.3, 0.9, clearing) : 0;
      veil.style.opacity = arrived ? (1 - clearing) ** 1.4 : 0;
      if (arrived) {
        // White over black would be grey, so the light turns pale blue as it thins
        const [r, g] = [lerp(255, 126, ramp(0, 0.5, clearing)), lerp(255, 82, ramp(0, 0.5, clearing))];
        veil.style.background = `rgb(${r}, ${g}, 255)`;
        profile.style.setProperty("--in", ramp(ENTER, 0.86, p));
        // The words scroll with the page, the portrait stays
        const up = Math.max(0, window.scrollY - marks.about);
        profile.style.setProperty("--up", `${-up}px`);
        profile.style.setProperty("--read", ramp(0.1, 0.75, up / h));
        profile.toggleAttribute("data-past", up > h);
        profile.style.setProperty("--mx", still ? 0 : mouse.x);
        profile.style.setProperty("--my", still ? 0 : mouse.y);
        // Until the mouse moves, the light comes from the upper left
        const light = mouse.moved ? { x: ((mouse.x + 1) / 2) * w, y: ((mouse.y + 1) / 2) * h } : { x: box.x, y: h * 0.25 };
        profile.style.setProperty("--lx", `${light.x - box.x}px`);
        profile.style.setProperty("--ly", `${light.y - box.y}px`);
        ring.draw(rot * 2.6, ramp(ENTER + 0.02, 0.84, p));
      }

      // The hole opening in the last sheet
      if (inLoop) {
        const r = lerpRadius(q, w, h, portrait);
        loop.style.setProperty("--x", `${cx}px`);
        loop.style.setProperty("--y", `${cy}px`);
        loop.style.setProperty("--r", `${r}px`);
        loop.style.setProperty("--hint", String(1 - ramp(0.05, 0.3, q)));
        // Your name goes in first, the nearest letter leading
        const far = Math.max(...letterRest.map((b) => Math.hypot(b.x - cx, b.y - cy)));
        letters.forEach((el, i) => {
          const dx = letterRest[i].x - cx;
          const dy = letterRest[i].y - cy;
          const wait = (Math.hypot(dx, dy) / far) * 0.55;
          const t = clamp((clamp((q - 0.02) / 0.5) - wait) / 0.45);
          swallow(el, dx, dy, t * t * (3 - 2 * t), 2.6);
        });
      }
    }

    function release() {
      if (pulled) pulled.style.transform = "";
      pulled = null;
    }

    // A trip drags the page in with it, and lets the next one settle
    function pull(at) {
      const page = document.querySelector("[data-pulled]") ?? sheets;
      pulled = page;
      const t = trip.k * trip.k;
      const size = trip.phase === "in" ? 1 - 0.3 * t : 1 + 0.12 * t;
      const top = page === sheets ? window.scrollY : 0;
      page.style.transformOrigin = `${at.x}px ${at.y + top}px`;
      page.style.transform = `rotate(${trip.phase === "in" ? 0.16 * t : 0}rad) scale(${size})`;
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const passed = (now - last) / 1000;
      const dt = Math.min(passed, 0.05);
      last = now;
      const target = window.scrollY;
      y += (target - y) * (1 - Math.pow(0.0015, dt));
      if (Math.abs(target - y) < 0.4) y = target;
      // By the real clock, so a slow device shows fewer pictures, not a longer trip
      if (advance(Math.min(passed, 0.16))) {
        // Somewhere else now: start there, don't glide over
        y = window.scrollY;
        shown = null;
        intro = INTRO.end;
      }
      // Wait for the font, or the words would land in the wrong places
      if (intro < INTRO.end && (fontsReady || intro < INTRO.first - 0.1)) intro += dt;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      render(dt);
      if (drawn && !document.hidden) look(passed);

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
      mouse.moved ||= e.pointerType === "mouse";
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
      trip.release = release;
      trip.ready = true;
      raf = requestAnimationFrame(frame);
      window.addEventListener("pointermove", onPointer, { passive: true });
    }

    return () => {
      trip.ready = false;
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
      <p className="deep-title" aria-hidden="true">
        <span>Tool</span>
        <span>kit</span>
      </p>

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
