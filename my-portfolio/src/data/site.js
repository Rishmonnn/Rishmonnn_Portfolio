/*
 * Your public details, used everywhere on the site.
 * Anything left as null is simply not shown.
 */
const site = {
  name: "Richmond Ajias",
  github: "https://github.com/Rishmonnn",
  email: null, // e.g. "you@gmail.com"
  linkedin: null, // e.g. "https://linkedin.com/in/your-name"
  formspreeId: null, // from formspree.io. The contact form needs this to send
  currently: "AquaReserve prototype and AERIS architecture",

  // The full-screen portrait after the fall
  school: "PHINMA COC",
  timeZone: "Asia/Manila", // for the clock
  line: "Computer engineering student building hardware and the software that makes it think.",
  focus: ["Embedded systems", "Firmware in C++", "Digital logic", "Full-stack web", "Systems architecture"],
};

export const channels = [
  site.email && { label: "Email", text: site.email, href: `mailto:${site.email}` },
  site.github && { label: "GitHub", text: site.github, href: site.github },
  site.linkedin && { label: "LinkedIn", text: site.linkedin, href: site.linkedin },
].filter(Boolean);

export default site;
