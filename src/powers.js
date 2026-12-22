// Being an animal, like a power-up in Super Mario: name one of a place's `powers` right and the
// explorer turns into it, with what the real animal can do. A hit takes the power before a heart.
// Slice one: three animals, in the Backyard only.
//
// `speed` is how fast it runs, `body` how tall it is for hits and stars, `size` how big it is drawn,
// `leap` how fast it jumps up. `fly` flaps up while jump is held, as high as its
// `ceiling`, where most of the sky stars are, and glides down; `climb` goes up a tree
// while jump is held.
export const POWERS = {
  cardinal: { speed: 330, body: 90, size: 105, leap: 450, fly: true, ceiling: 400, does: "Flies", go: "Fly! ▶", how: "Hold ⬆ to fly up over the trees!" },
  anole: { speed: 290, body: 60, size: 100, leap: 900, climb: true, does: "Climbs", go: "Climb! ▶", how: "Hold ⬆ at a tree to climb it with your sticky toes!" },
  squirrel: { speed: 310, body: 90, size: 95, leap: 1160, does: "Leaps", go: "Leap! ▶", how: "Tap ⬆ for a giant leap, from branch to branch!" }
};

// The power the walk has now, or undefined as the explorer.
export const powerOf = walk => POWERS[walk.form];
export const hasPower = (place, kind) => place.powers.includes(kind);

// Turns the explorer into `kind`, if it has a power in this place. An animal `picked` at the start of a
// replay stays until a hit, even when the child names another one. Returns whether the child is `kind` now.
export function become(walk, kind, picked = false) {
  if (!hasPower(walk.place, kind)) return false;
  if (walk.picked && walk.form && walk.form !== kind) return false;
  changeInto(walk, kind);
  walk.picked ||= picked;
  return true;
}

// Back to the explorer: after a hit, or when the level is tried again.
export function losePower(walk) {
  changeInto(walk, null);
  walk.picked = false;
}

function changeInto(walk, form) {
  if (form) walk.lastForm = form;
  Object.assign(walk, { form, climbing: false, changedAt: walk.time });
}
