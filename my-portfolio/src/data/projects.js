/*
 * art picks the drawing on the card. They live in src/art/scenes.js:
 *   water    rain, a whirlpool and a tank     (made for AquaReserve)
 *   records  linked student records           (made for AERIS)
 *   circuit  a chip with sensors around it
 *   windows  browser windows falling inwards
 *
 * slug is the address of its full-screen page: yoursite.com/#work/<slug>
 * story is the text on that page. Give each project its own, or leave it out.
 */
const outline = [
  { title: "The problem", text: "What was missing or broken before you built this, and for whom." },
  { title: "How it works", text: "The main parts and how they fit together. Name the decision you are proudest of." },
  { title: "What came of it", text: "The result, a number if you have one, and what you would do differently." },
];

const projects = [
  {
    id: 1,
    art: "water",
    slug: "project-one",
    title: "Project One",
    description:
      "What it does, who it is for, and the engineering problem it solves.",
    story: outline,
    category: "Hardware",
    year: "2026",
    tech: ["Verilog", "FPGA"],
    live: "https://example.com",
    code: "https://github.com",
  },
  {
    id: 2,
    art: "records",
    slug: "project-two",
    title: "Project Two",
    description:
      "A short description of this project and your specific role in it.",
    story: outline,
    category: "Software",
    year: "2025",
    tech: ["C++", "Linux"],
    live: "https://example.com",
    code: "https://github.com",
  },
  {
    id: 3,
    art: "circuit",
    slug: "project-three",
    title: "Project Three",
    description:
      "Mention the outcome, a metric, or what you learned building it.",
    story: outline,
    category: "Hardware",
    year: "2025",
    tech: ["Arduino", "Sensors"],
    live: "https://example.com",
    code: "https://github.com",
  },
  {
    id: 4,
    art: "windows",
    slug: "project-four",
    title: "Project Four",
    description: "One more project. Keep to three to five of your strongest.",
    story: outline,
    category: "Software",
    year: "2024",
    tech: ["React", "Node"],
    live: "https://example.com",
    code: "https://github.com",
  },
];

export default projects;
