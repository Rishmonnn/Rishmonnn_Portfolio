/*
 * art picks the drawing on the card. They live in src/art/scenes.js:
 *   water    rain, a whirlpool and a tank     (made for AquaReserve)
 *   records  linked student records           (made for AERIS)
 *   circuit  a chip with sensors around it
 *   windows  browser windows falling inwards
 */
const projects = [
  {
    id: 1,
    art: "water",
    title: "Project One",
    description:
      "What it does, who it is for, and the engineering problem it solves.",
    category: "Hardware",
    year: "2026",
    tech: ["Verilog", "FPGA"],
    live: "https://example.com",
    code: "https://github.com",
  },
  {
    id: 2,
    art: "records",
    title: "Project Two",
    description:
      "A short description of this project and your specific role in it.",
    category: "Software",
    year: "2025",
    tech: ["C++", "Linux"],
    live: "https://example.com",
    code: "https://github.com",
  },
  {
    id: 3,
    art: "circuit",
    title: "Project Three",
    description:
      "Mention the outcome, a metric, or what you learned building it.",
    category: "Hardware",
    year: "2025",
    tech: ["Arduino", "Sensors"],
    live: "https://example.com",
    code: "https://github.com",
  },
  {
    id: 4,
    art: "windows",
    title: "Project Four",
    description: "One more project. Keep to three to five of your strongest.",
    category: "Software",
    year: "2024",
    tech: ["React", "Node"],
    live: "https://example.com",
    code: "https://github.com",
  },
];

export default projects;
