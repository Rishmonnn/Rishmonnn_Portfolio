import { useEffect, useState } from "react";

const SLIDERS = [
  { key: "speed", label: "Spin", min: 0.2, max: 4 },
  { key: "pull", label: "Gravity", min: 0, max: 2 },
  { key: "trail", label: "Trails", min: 0.2, max: 2.5 },
];

export default function GravityControls({ settings, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [atTop, setAtTop] = useState(true);

  // Only offered on the opening screen, where you can see what it does
  useEffect(() => {
    const check = () => setAtTop(window.scrollY < window.innerHeight * 0.6);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  if (!atTop) return null;

  return (
    <div className="dock dock-right">
      {isOpen && (
        <div className="panel gravity">
          {SLIDERS.map(({ key, label, min, max }) => (
            <label key={key}>
              {label}
              <input
                type="range"
                min={min}
                max={max}
                step="0.1"
                value={settings[key]}
                onChange={(e) => onChange(key, parseFloat(e.target.value))}
              />
            </label>
          ))}
        </div>
      )}
      <button onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen}>
        {isOpen ? "Close" : "Gravity"}
      </button>
    </div>
  );
}
