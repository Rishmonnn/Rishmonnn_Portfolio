/*
 * Keeps the hole smooth on slow devices: it watches how long each picture
 * takes, and draws fewer trails at a lower resolution until it keeps up. If
 * that doesn't help, the device just shows few pictures a second (a phone
 * saving its battery, say), so it goes back to the full thing.
 */
const LEVELS = [
  { share: 1, sharp: 2 },
  { share: 0.65, sharp: 1.5 },
  { share: 0.42, sharp: 1.1 },
  { share: 0.26, sharp: 0.8 },
];
const SLOW = 0.024; // seconds. Under about 42 pictures a second
const LOOK = 50; // pictures to judge by
const SETTLE = 15; // pictures to ignore after a change

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

export function createPace(change) {
  let level = 0;
  let times = [];
  let skip = SETTLE;
  let before = null; // what it was before the last step down
  let done = false;

  function go(to) {
    level = to;
    skip = SETTLE;
    change(LEVELS[level]);
  }

  // Call it with the seconds since the last picture, while the hole is drawn
  return function look(seconds) {
    if (done || seconds > 0.4) return; // another tab, or a hiccup
    if (skip-- > 0) return;
    times.push(seconds);
    if (times.length < LOOK) return;
    const now = middle(times);
    times = [];
    if (before !== null && now > before * 0.9) {
      done = true;
      go(0);
    } else if (now > SLOW && level < LEVELS.length - 1) {
      before = now;
      go(level + 1);
    } else if (now > SLOW) done = true; // as light as it gets
  };
}
