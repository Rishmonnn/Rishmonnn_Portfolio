// The logo: a crescent moon with a bolt through it. Same drawing as public/favicon.svg
export default function StormMark() {
  return (
    <svg className="storm-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M30 4A20 20 0 1 0 44 30 17 17 0 0 1 30 4Z" fill="currentColor" />
      <path d="M36 3 21 25h8l-6 20 20-26h-9l8-16Z" className="mark-bolt" />
    </svg>
  );
}
