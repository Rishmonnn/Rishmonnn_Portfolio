import { useState } from "react";
import site, { channels } from "../data/site";

export default function Contact() {
  const [status, setStatus] = useState("idle"); // idle | sending | success | error

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!site.formspreeId) {
      setStatus("error"); // add your Formspree ID in data/site.js
      return;
    }
    setStatus("sending");
    try {
      const response = await fetch(`https://formspree.io/f/${site.formspreeId}`, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      setStatus(response.ok ? "success" : "error");
      if (response.ok) form.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="contact" className="sheet contact">
      <div className="wrap contact-grid">
        <div>
          <h2 className="giant">
            <span>Get in</span> <span>touch</span>
          </h2>
          <p className="contact-intro">
            Have a project, an opportunity, or just want to say hi? Send me a
            message.
          </p>
          <ul className="channels">
            {channels.map((c) => (
              <li key={c.label}>
                <a href={c.href} target="_blank" rel="noreferrer">
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" type="text" autoComplete="name" required />
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="message">Message</label>
          <textarea id="message" name="message" rows="5" required />
          <button type="submit" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send message"}
          </button>
          {status === "success" && (
            <p role="status">Thanks! Your message was sent.</p>
          )}
          {status === "error" && (
            <p role="alert">
              Your message wasn't sent. Please use one of the links instead.
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
