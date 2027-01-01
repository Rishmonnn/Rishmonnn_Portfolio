import { useState } from "react";
import StormMark from "./StormMark";
import { motion, useScroll, useMotionValueEvent } from "motion/react";

const links = [
  { href: "#about", label: "About" },
  { href: "#experience", label: "Logs" },
  { href: "#projects", label: "Projects" },
  { href: "#contact", label: "Contact", cta: true },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const { scrollY, scrollYProgress } = useScroll();

  // Clear over the hero, solid once you start moving
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 40));

  return (
    <header className={`navbar ${scrolled || open ? "solid" : ""}`}>
      <nav className="container nav-inner" aria-label="Main">
        <a href="#home" className="logo" aria-label="Back to top">
          <StormMark />
        </a>
        <ul className={`nav-links ${open ? "open" : ""}`}>
          {links.map((link) => (
            <li key={link.href} className={link.cta ? "nav-cta" : undefined}>
              <a href={link.href} onClick={() => setOpen(false)}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="nav-right">
          <button
            className="menu-btn"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </nav>
      <motion.div
        className="progress-bar"
        style={{ scaleX: scrollYProgress }}
      />
    </header>
  );
}
