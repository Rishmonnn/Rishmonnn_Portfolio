import { useState, useEffect } from "react";
import { HERO_RUNWAY_VH } from "../config";

export default function StormControls({ settings, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      // Calculate total pixel height of the hero runway
      const heroHeight = window.innerHeight * HERO_RUNWAY_VH;

      // Hide HUD once the user scrolls past the hero stage
      if (window.scrollY > heroHeight - window.innerHeight) {
        setIsVisible(false);
        setIsOpen(false); // Close drawer if it was open
      } else {
        setIsVisible(true);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // Check initial position on load
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!isVisible) return null;

  return (
    <div className="hud hud-right">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn hud-btn"
      >
        {isOpen ? "Close [X]" : "Storm control"}
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            bottom: "60px",
            right: 0,
            width: "280px",
            background: "var(--panel)",
            border: "1px solid var(--line)",
            backdropFilter: "blur(12px)",
            padding: "1.5rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.75rem",
            color: "var(--ink)",
            display: "grid",
            gap: "1.2rem",
            boxShadow: "0 20px 40px rgba(3, 8, 50, 0.6)",
          }}
        >
          <p
            style={{
              color: "var(--volt)",
              letterSpacing: "0.15em",
              textTransform: "uppercase",
            }}
          >
            // STORM CONTROL
          </p>

          <label style={{ display: "grid", gap: "0.4rem" }}>
            <span>Strike rate: {settings.strikes}x</span>
            <input
              type="range"
              min="0.2"
              max="3"
              step="0.1"
              value={settings.strikes}
              onChange={(e) => onChange("strikes", parseFloat(e.target.value))}
              style={{ accentColor: "var(--volt)", cursor: "pointer" }}
            />
          </label>

          <label style={{ display: "grid", gap: "0.4rem" }}>
            <span>Glow: {settings.glow}x</span>
            <input
              type="range"
              min="0.1"
              max="2.5"
              step="0.1"
              value={settings.glow}
              onChange={(e) => onChange("glow", parseFloat(e.target.value))}
              style={{ accentColor: "var(--volt)", cursor: "pointer" }}
            />
          </label>

          <label style={{ display: "grid", gap: "0.4rem" }}>
            <span>Moon lit: {Math.round(50 - 50 * Math.cos(settings.phase * Math.PI * 2))}%</span>
            <input
              type="range"
              min="0.5"
              max="0.95"
              step="0.01"
              value={settings.phase}
              onChange={(e) =>
                onChange("phase", parseFloat(e.target.value))
              }
              style={{ accentColor: "var(--volt)", cursor: "pointer" }}
            />
          </label>
        </div>
      )}
    </div>
  );
}
