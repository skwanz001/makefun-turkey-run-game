// Turkey Run — a tiny seeded random generator.
// One job: deterministic randomness, so a screenshot staged with a seed
// looks the same every time it is taken, and the same run can be replayed.

export function makeRng(seed) {
  // mulberry32: small, fast, and good enough for spawning obstacles.
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function chance(rng, p) {
  return rng() < p;
}
