import site from "../data/site";

// The last sheet has a hole in it. Cosmos.jsx opens it with --x, --y and --r,
// pulls the name in letter by letter, then steps back to the top of the page
// once you've been swallowed.
export default function Loop() {
  const fall = () =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "smooth",
    });

  return (
    <div id="loop">
      <div className="loop-sheet">
        <p className="loop-name" aria-hidden="true">
          {site.name.split(" ").map((part) => (
            <span key={part}>
              {[...part].map((letter, i) => (
                <b data-letter key={i}>
                  {letter}
                </b>
              ))}
            </span>
          ))}
        </p>
        <button onClick={fall}>Fall back in</button>
      </div>
    </div>
  );
}
