import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import site from "../data/site";

const links = [
  { id: "about", label: "About" },
  { id: "projects", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
];

// The section in the middle of the screen, or null during the fall and the loop
function useCurrent(bar) {
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    let raf = 0;
    const look = () => {
      raf = 0;
      const end = document.documentElement.scrollHeight - window.innerHeight;
      bar.current.style.setProperty("--far", Math.min(1, Math.max(0, window.scrollY / end)));
      const middle = window.innerHeight * 0.5;
      const found = links.find(({ id }) => {
        const b = document.getElementById(id).getBoundingClientRect();
        return b.top <= middle && b.bottom > middle;
      });
      setCurrent(found?.id ?? null);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(look);
    };
    // A link straight to a section arrives before the section exists
    const { hash } = window.location;
    if (links.some(({ id }) => hash === `#${id}`)) {
      const land = () => document.querySelector(hash).scrollIntoView({ behavior: "instant" });
      land();
      // The fonts change how tall things are, so land again, unless you moved
      const at = window.scrollY;
      document.fonts?.ready.then(() => {
        if (Math.abs(window.scrollY - at) < 2) land();
      });
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [bar]);
  return current;
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const bar = useRef(null);
  const current = useCurrent(bar);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <div id="menu" className={`menu ${open ? "open" : ""}`}>
        {links.map(({ id, label }) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={current === id ? "true" : undefined}
            onClick={() => setOpen(false)}
          >
            {label}
          </a>
        ))}
      </div>
      <header className="navbar" ref={bar}>
        <a href="#home" className="logo">
          {site.name}
        </a>
        <nav aria-label="Main">
          {links.map(({ id, label }) => (
            <a key={id} href={`#${id}`} aria-current={current === id ? "true" : undefined}>
              {current === id && (
                <motion.span
                  className="here"
                  layoutId="here"
                  transition={reduce ? { duration: 0 } : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                />
              )}
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <button
          className="menu-btn"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="menu"
        >
          {open ? "Close" : "Menu"}
        </button>
      </header>
    </>
  );
}
