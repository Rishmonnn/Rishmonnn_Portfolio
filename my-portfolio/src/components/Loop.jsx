// The last sheet has a hole in it. Cosmos.jsx opens it with --x, --y and --r,
// then steps back to the top of the page once you've been swallowed.
export default function Loop() {
  const fall = () =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "smooth",
    });

  return (
    <div id="loop">
      <div className="loop-sheet">
        <button onClick={fall}>Fall back in</button>
      </div>
    </div>
  );
}
