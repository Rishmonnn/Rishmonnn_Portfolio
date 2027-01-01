import { useState } from "react";
import StormMark from "./StormMark";
import { motion, useScroll, useMotionValueEvent } from "motion/react";

const links = [
  { href: "#about", label: "About", n: "01" },
  { href: "#experience", label: "Logs", n: "02" },
  { href: "#projects", label: "Projects", n: "03" },
  { href: "#contact", label: "Contact", n: "04" },
];

// The readout waxes from new moon to full as you scroll the page
const PHASES = [
  "NEW MOON",
  "CRESCENT",
  "FIRST QUARTER",
  "GIBBOUS",
  "FULL MOON",
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [percent, setPercent] = useState(0);

  const { scrollYProgress } = useScroll(); // whole-page progress, 0 to 1

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setPercent(Math.round(v * 100));
  });
  const phase = PHASES[Math.min(4, Math.floor(percent / 24))];

  return (
    <header className="navbar">
      <nav className="container nav-inner" aria-label="Main">
        <a href="#home" className="logo" aria-label="Back to top">
          <StormMark />
        </a>
        <ul className={`nav-links ${open ? "open" : ""}`}>
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} onClick={() => setOpen(false)}>
                <span>{link.n}</span>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="nav-right">
          <span className="label scroll-readout">
            {String(percent).padStart(3, "0")}% [{phase}]
          </span>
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
