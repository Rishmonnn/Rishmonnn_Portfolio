import { useState, useRef, useEffect } from "react";
import projectsData from "../data/projects";
import experienceData from "../data/experience";
import { channels } from "../data/site";

export default function SysShell() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState([
    {
      type: "system",
      text: "SYS-SHELL v2.4 // TYPE 'help' FOR AVAILABLE COMMANDS",
    },
  ]);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      // Scroll the log only, never the page behind it
      const log = bottomRef.current?.parentElement;
      if (log) log.scrollTop = log.scrollHeight;
    }
  }, [history, isOpen]);

  const handleCommand = (e) => {
    e.preventDefault();
    const cmd = input.trim().toLowerCase();
    if (!cmd) return;

    let response = "";
    switch (cmd) {
      case "help":
        response =
          "AVAILABLE COMMANDS:\n- about: Display engineer profile\n- skills: List technical stack\n- projects: View selected works\n- experience: View hardware revision logs\n- contact: Get communication channels\n- clear: Purge terminal history";
        break;
      case "about":
        response =
          "Computer engineer designing low-level firmware and high-performance software systems.";
        break;
      case "skills":
        response =
          "STACK: C / C++, Python, Verilog, Embedded Systems, Linux, React, Git, PCB Design";
        break;
      case "projects":
        response = projectsData
          .map(
            (p) =>
              `[${p.category}] ${p.title} (${p.year}) - ${p.tech.join(", ")}`,
          )
          .join("\n");
        break;
      case "experience":
        response = experienceData
          .map((e) => `${e.rev}: ${e.role} @ ${e.company} (${e.period})`)
          .join("\n");
        break;
      case "contact":
        response = channels.map((c) => `${c.label}: ${c.text}`).join("\n");
        break;
      case "clear":
        setHistory([]);
        setInput("");
        return;
      default:
        response = `Command not recognized: '${cmd}'. Type 'help' for valid directives.`;
    }

    setHistory((prev) => [
      ...prev,
      { type: "user", text: `> ${input}` },
      { type: "output", text: response },
    ]);
    setInput("");
  };

  return (
    <div className="dock dock-left">
      {isOpen && (
        <div className="panel shell">
          <div className="shell-log">
            {history.map((item, i) => (
              <p key={i} className={item.type}>
                {item.text}
              </p>
            ))}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={handleCommand}>
            <span aria-hidden="true">$</span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="type a command"
              aria-label="Terminal command"
              autoFocus
            />
          </form>
        </div>
      )}
      <button onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen}>
        {isOpen ? "Close" : "Terminal"}
      </button>
    </div>
  );
}
