// The obstacle course along a trail, like a Super Mario level: logs to jump over, stars to catch, and
// the place's `hazard` coming at the explorer. Every other gap between two animals has a log with stars
// arcing over it; the other gaps have a hazard lane, with stars floating up high, caught with a jump.
// A lane runs past the bush on its left to the log behind it, so a child waiting at the bush has to
// jump too. Heights are measured up from the path.
export function layCourse(animals, hazard) {
  const logs = [];
  const stars = [];
  const lanes = [];
  animals.slice(1).forEach((animal, index) => {
    const x = (animals[index].x + animal.x) / 2;
    if (index % 2 === 0) {
      const log = { x, w: 90 + index % 4 * 15, h: 45 + index % 3 * 10 };
      logs.push(log);
      for (const dx of [-75, 0, 75]) stars.push({ x: x + dx, y: log.h + (dx ? 85 : 125) });
    } else {
      for (const dx of [-55, 0, 55]) stars.push({ x: x + dx, y: dx ? 135 : 165 });
      const behind = logs.at(-1);
      lanes.push({ from: animal.x - 120, to: behind.x + behind.w / 2 + 30, offset: index * 0.37, kind: hazard });
    }
  });
  return { logs, stars, lanes };
}

// The course where children turn into animals: longer runs between the bushes, so there is more playing
// than stopping, and a long stretch to enjoy each power right after its bush. `decks` are trees with a
// branch to stand on, too high for the explorer; one marked `home` is the tree an animal lives in, behind
// its bush. Every bush has a log before it, and the hazards of the
// next run come past the bush to that log. A power's stretch starts with no
// hazards near, so a child gets to use it before it can be lost.
const RUN = 1300;
const STRETCH = 2600;
const LEAP = 265; // how far a squirrel leaps from a branch, so how far apart its branches are
const BRANCH = 255; // how high a branch is: over a jump from the tallest log, under a squirrel's leap

export function spreadOut(count, powerIndexes) {
  const xs = [650];
  for (let index = 1; index < count; index++) xs.push(xs.at(-1) + (powerIndexes.includes(index - 1) ? STRETCH : RUN));
  return xs;
}

export function layPowerCourse(animals, hazard, powers) {
  const course = { logs: [], stars: [], lanes: [], decks: [] };
  const star = (x, y) => course.stars.push({ x, y });
  const arc = (x, y, spread = 55, rise = 30) => { for (const side of [-1, 0, 1]) star(x + side * spread, side ? y : y + rise); };
  const tree = (x, w = 190, home = false) => {
    course.decks.push({ x, w, h: BRANCH, home });
    for (const side of [-1, 0, 1]) star(x + side * 55, BRANCH + 70);
  };
  const lane = (from, to) => course.lanes.push({ from, to, offset: course.lanes.length * 0.74, kind: hazard });
  const homeOf = animal => { if (animal.lane === "tree") tree(animal.x, 190, true); };
  homeOf(animals[0]);
  animals.slice(1).forEach((animal, index) => {
    const before = animals[index];
    const { x } = before;
    const past = index ? course.logs.at(-1) : null;
    const stretch = powers.includes(before.kind) ? STRETCHES[before.kind] : null;
    if (stretch) stretch({ x, star, arc, tree, lane });
    else {
      arc(x + 300, 135);
      if (index % 2) tree(x + 700);
      else for (let step = 0; step < 4; step++) star(x + 560 + step * 95, 410 + (step % 3 ? 45 : 0));
    }
    if (past && !stretch) lane(x + 520, past.x + past.w / 2 + 30);
    const log = { x: animal.x - 260, w: 90 + index % 4 * 15, h: 45 + index % 3 * 10 };
    course.logs.push(log);
    for (const dx of [-75, 0, 75]) star(log.x + dx, log.h + (dx ? 85 : 125));
    homeOf(animal);
  });
  return course;
}

// What fills the long stretch after each power's bush.
const STRETCHES = {
  // A winding trail of stars over the treetops: just holding jump catches most, steering catches all.
  cardinal({ x, star, arc }) {
    for (let step = 0; step < 14; step++) star(x + 420 + step * 125, 435 + Math.round(Math.sin(step * 0.9) * 55));
    arc(x + 300, 135);
    arc(x + 1300, 135);
  },
  // Three trees to climb, with stars up the trunk; ants only from the second.
  anole({ x, star, tree, lane }) {
    for (const along of [650, 1150, 1850]) {
      tree(x + along, 240);
      star(x + along, 200);
    }
    lane(x + 1700, x + 800);
  },
  // Six branches in a row, one leap apart, so just holding jump goes from branch to branch, with
  // stars between them.
  squirrel({ x, star, tree, lane }) {
    for (let step = 0; step < 6; step++) {
      tree(x + 650 + step * LEAP, 190);
      if (step) star(x + 650 + (step - 0.5) * LEAP, BRANCH + 285);
    }
    lane(x + 1900, x + 1000);
  }
};
