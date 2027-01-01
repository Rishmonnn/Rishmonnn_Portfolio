/*
 * Moon phase geometry, shared by the canvas and the SVG artwork.
 *
 * phase: 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.
 * Returns an SVG path for the LIT part of the disc.
 * For the dark part, ask for phase + 0.5.
 */
export function phasePath(cx, cy, r, phase) {
  const f = ((phase % 1) + 1) % 1;
  const k = Math.cos(f * Math.PI * 2);
  const waxing = f < 0.5;
  const limb = waxing ? 1 : 0;
  const terminator = k > 0 === waxing ? 0 : 1;
  const rx = Math.max(Math.abs(k) * r, 0.001);
  return (
    `M${cx} ${cy - r}` +
    `A${r} ${r} 0 0 ${limb} ${cx} ${cy + r}` +
    `A${rx} ${r} 0 0 ${terminator} ${cx} ${cy - r}Z`
  );
}
