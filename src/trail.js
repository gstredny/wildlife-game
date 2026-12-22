// One walk along a trail: where the explorer is, where each animal is, and which animals are found.
// Like a little Super Mario level: every animal hides at its spot until the explorer gets there on
// this walk, and a hit from a hazard costs a heart. No drawing here, so the rules can be tested without a
// browser.
import { hazardAt, HAZARDS } from "./hazards.js";
import { become, losePower, powerOf } from "./powers.js";

export const WALK_SPEED = 260;
export const REACH = 230; // how close the explorer must be to take a met animal's picture again
export const SPOT = 50; // how close the explorer must come to a hiding animal's spot to find it
export const EDGE = 90; // the explorer stops this far from either end of the trail
const JUMP_SPEED = 900; // straight up, so a jump rises about 175 over the path, like Mario's floaty jump
const GRAVITY = 2300;
const HALF = 26; // half the explorer's width, for bumping into logs
const HIT_HALF = 18; // the part of the explorer a hazard must touch: narrower than their body, to be kind
const BODY = 150; // the explorer's height, for catching stars
const STAR_REACH = 36;
export const LIVES = 3; // hearts at the start of each level
export const SAFE = 1.5; // seconds the explorer blinks after starting again; nothing hits them meanwhile
const TUMBLE = 1.6; // seconds of tumbling off the screen after a hit
const TUMBLE_SPEED = 900; // the little pop up before the tumble
const BOUNCE = 550; // the hop up off a squished hazard
export const CEILING = 520; // as high as anything goes, so it stays on the screen
const FLAP = 1800; // how fast a flying animal speeds up while jump is held
const RISE = 340; // its fastest climb
const GLIDE = 900; // the gentle pull down on open wings
const SINK = 230; // its fastest glide down
const CLIMB = 260; // how fast a climber goes up a trunk
const TRUNK = SPOT + 10; // how close to a trunk a climber can grab it: from where an animal's card closes

// `y` is how high the explorer's feet are above the path; `found` is the player's Field Guide and
// `met` the animals that came out on this walk; `stars` holds the stars caught on this walk;
// `endedAt` is when the explorer reached the goal flag at the end, or null. `lives` is the hearts
// left, `dying` counts down the tumble after a hit, and `safe` the blinking after starting again at
// `checkpoint`, the last bush reached. `stomped` holds the hazards squished on this walk. `form` is the
// animal the explorer is now (see powers.js), or null, and `lastForm` the last one it was; `picked` says it was chosen for a replay,
// `climbing` that it is on a trunk, and `changedAt` is when it last changed, for the puff of smoke.
export function createWalk(place, found = new Set()) {
  return { place, x: EDGE + 40, y: 0, vy: 0, facing: 1, moving: false, target: null, time: 0, found,
    met: new Set(), stars: new Set(), endedAt: null, lives: LIVES, dying: 0, safe: 0, checkpoint: EDGE + 40,
    stomped: new Set(), form: null, lastForm: null, picked: false, climbing: false, changedAt: null };
}

// Jumps, if the explorer is standing on the path, a log or a branch. Returns whether it jumped.
export function jump(walk) {
  if (walk.dying || !walk.lives || walk.vy !== 0 || walk.y !== floorAt(walk, walk.x)) return false;
  if (canClimb(walk)) return false; // jump held at a trunk climbs it instead
  walk.vy = powerOf(walk)?.leap ?? JUMP_SPEED;
  return true;
}

// An animal wanders: it rests at one end, walks across, rests, walks back. Returns where it is at
// `time`, which way it faces, and whether it is walking.
export function animalAt(animal, time) {
  if (!animal.roam) return { x: animal.x, facing: -1, walking: false };
  const phase = ((time / animal.period + animal.x * 0.0137) % 1 + 1) % 1;
  const ease = t => t * t * (3 - 2 * t);
  let offset, facing, walking;
  if (phase < 0.2) [offset, facing, walking] = [-1, -1, false];
  else if (phase < 0.5) [offset, facing, walking] = [-1 + 2 * ease((phase - 0.2) / 0.3), 1, true];
  else if (phase < 0.7) [offset, facing, walking] = [1, 1, false];
  else [offset, facing, walking] = [1 - 2 * ease((phase - 0.7) / 0.3), -1, true];
  return { x: animal.x + offset * animal.roam, facing, walking };
}

export function inReach(walk, animal) {
  return Math.abs(animalAt(animal, walk.time).x - walk.x) <= REACH;
}

// The met animal the explorer can photograph again right now: the closest one in reach.
export function snapTarget(walk) {
  const inRange = walk.place.animals.filter(animal => walk.met.has(animal.kind) && inReach(walk, animal));
  const distance = animal => Math.abs(animalAt(animal, walk.time).x - walk.x);
  return inRange.sort((first, second) => distance(first) - distance(second))[0] ?? null;
}

// Walk toward a spot on the trail (a tap on the ground), or toward a met animal to photograph it.
export function walkTo(walk, x, animal = null) {
  walk.target = { x: clamp(x, walk.place.length), animal };
}

// Takes the animal's picture. `first` is true the first time this kind is found.
export function snap(walk, animal) {
  const first = !walk.found.has(animal.kind);
  walk.found.add(animal.kind);
  walk.met.add(animal.kind);
  walk.target = null;
  return { kind: animal.kind, first };
}

// The child named the animal right. One with a power here turns them into it; any other gives back the last
// power they lost, blinking a moment, since ants are often right by the bush. Returns the animal they
// turned into, or null if nothing changed.
export function answer(walk, kind) {
  if (become(walk, kind)) return kind;
  if (walk.form || !walk.lastForm || !walk.lives) return null;
  become(walk, walk.lastForm);
  walk.safe = SAFE;
  return walk.form;
}

// Moves time on by `dt` seconds. `move` is -1, 0 or 1 from the arrow keys or buttons, and cancels
// any walk to a tapped spot; `held` is whether jump is held down, to fly or climb. Returns what
// happened: { snap } when the explorer reaches a hiding animal
// or a tapped animal comes into reach, { stars } for how many stars were caught, { stomped: true } when
// the explorer lands on a hazard and squishes it, { end: true } the
// first time the explorer reaches the goal flag at the end. { lostPower: true } when a hazard hits an
// animal, which is the explorer again. { died: true } when a hazard hits the explorer, then,
// after the tumble, { respawn: true } or, with no hearts left, { gameOver: true } once.
export function stepWalk(walk, dt, move = 0, held = false) {
  walk.time += dt;
  if (walk.dying) return tumble(walk, dt);
  if (!walk.lives) return {};
  walk.safe = Math.max(0, walk.safe - dt);
  if (move) walk.target = null;
  let direction = move;
  let goal = null;
  if (walk.target) {
    const { animal } = walk.target;
    if (animal && inReach(walk, animal)) return { snap: snap(walk, animal) };
    goal = animal ? animalAt(animal, walk.time).x : walk.target.x;
    const gap = goal - walk.x;
    if (gap === 0) walk.target = null;
    else direction = Math.sign(gap);
  }
  climb(walk, dt, direction, held);
  if (walk.climbing) direction = 0;
  walk.moving = direction !== 0;
  if (direction) walk.facing = direction;
  const distance = Math.min((powerOf(walk)?.speed ?? WALK_SPEED) * dt, goal === null ? Infinity : Math.abs(goal - walk.x));
  const next = clamp(walk.x + direction * distance, walk.place.length);
  const wall = wallBetween(walk, walk.x, next);
  walk.x = wall ? wall.x - direction * (wall.w / 2 + HALF) : next;
  // A walk to a tapped spot hops over a log in the way.
  if (wall && walk.target) jump(walk);
  const feet = walk.y;
  if (!walk.climbing) fall(walk, dt, held);
  const reached = walk.place.animals.filter(animal => animal.x - SPOT < walk.x).at(-1);
  if (reached && reached.x > walk.checkpoint) walk.checkpoint = reached.x;
  const stomped = stomp(walk, feet);
  if (!walk.safe && hit(walk)) return walk.form ? loseForm(walk) : die(walk);
  const result = {};
  if (stomped) result.stomped = true;
  const hiding = walk.place.animals.find(animal => !walk.met.has(animal.kind) && Math.abs(animal.x - walk.x) < SPOT);
  if (hiding) result.snap = snap(walk, hiding);
  const stars = catchStars(walk);
  if (stars) result.stars = stars;
  if (walk.endedAt === null && walk.x >= walk.place.length - EDGE - 1) {
    walk.endedAt = walk.time;
    result.end = true;
  }
  return result;
}

// The top of what the explorer stands on at `x`: a log, a branch below their feet, or the path (0).
// Branches are passed through from below and land on from above.
export function floorAt(walk, x) {
  const logs = walk.place.logs.filter(log => Math.abs(log.x - x) < log.w / 2 + HALF);
  const branches = walk.place.decks.filter(deck => walk.y >= deck.h && Math.abs(deck.x - x) < deck.w / 2);
  return Math.max(0, ...[...logs, ...branches].map(({ h }) => h));
}

const trunkAt = walk => walk.place.decks.find(deck => Math.abs(deck.x - walk.x) < TRUNK && walk.y < deck.h);
const canClimb = walk => Boolean(powerOf(walk)?.climb && trunkAt(walk));

// A climber at a trunk: jump held goes up, onto the branch at the top; let go, it clings where it is,
// until it walks off and drops.
function climb(walk, dt, direction, held) {
  const trunk = canClimb(walk) ? trunkAt(walk) : null;
  walk.climbing = Boolean(trunk && (held || (walk.climbing && !direction)));
  if (!walk.climbing) return;
  walk.target = null;
  walk.vy = 0;
  walk.x += Math.max(-CLIMB * dt, Math.min(CLIMB * dt, trunk.x - walk.x)); // hugs the trunk
  if (held) walk.y = Math.min(walk.y + CLIMB * dt, trunk.h);
  if (walk.y === trunk.h) walk.climbing = false;
}

// The nearest log taller than the explorer's feet between `from` and `to`, if any.
function wallBetween(walk, from, to) {
  const [low, high] = from < to ? [from, to] : [to, from];
  return walk.place.logs.filter(log => walk.y < log.h && log.x + log.w / 2 + HALF > low && log.x - log.w / 2 - HALF < high)
    .sort((first, second) => Math.abs(first.x - from) - Math.abs(second.x - from))[0] ?? null;
}

function fall(walk, dt, held) {
  const floor = floorAt(walk, walk.x); // before the fall, so a branch counts only from above
  if (!powerOf(walk)?.fly) walk.vy -= GRAVITY * dt;
  else if (held && walk.vy < RISE) walk.vy = Math.min(walk.vy + FLAP * dt, RISE);
  else walk.vy = Math.max(walk.vy - GLIDE * dt, -SINK);
  walk.y += walk.vy * dt;
  const ceiling = powerOf(walk)?.ceiling ?? CEILING;
  if (walk.y > ceiling) {
    walk.y = ceiling;
    walk.vy = 0;
  }
  if (walk.y <= floor) {
    walk.y = floor;
    walk.vy = 0;
  }
}

// Whether a hazard is touching the explorer, from their feet to their head. One dropping in can't hit
// until it has landed and settled, so a child sees it coming, and a flier flying away can't hit.
function hit(walk) {
  const body = powerOf(walk)?.body ?? BODY;
  return walk.place.lanes.some(lane => {
    const thing = hazardAt(lane, walk.time);
    const { half, tall } = HAZARDS[lane.kind];
    return thing && !thing.harmless && !squished(walk, lane, thing) && Math.abs(thing.x - walk.x) < HIT_HALF + half &&
      walk.y < thing.y + tall && thing.y < walk.y + body;
  });
}

// Whether this hazard was squished on this walk, so it is gone.
export const squished = (walk, lane, thing) => walk.stomped.has(`${lane.from}:${thing.round}`);

// Coming down onto a hazard that can be stomped, from `feet` (where the feet were before this step)
// in its top half or above, squishes it and bounces the explorer up. Returns whether one was squished.
function stomp(walk, feet) {
  if (walk.y >= feet) return false;
  const lane = walk.place.lanes.find(each => {
    const thing = hazardAt(each, walk.time);
    const { half, tall, stomp: soft } = HAZARDS[each.kind];
    return soft && thing && !thing.harmless && !squished(walk, each, thing) && Math.abs(thing.x - walk.x) < HIT_HALF + half &&
      feet >= thing.y + tall / 2 && walk.y < thing.y + tall;
  });
  if (!lane) return false;
  walk.stomped.add(`${lane.from}:${hazardAt(lane, walk.time).round}`);
  walk.vy = BOUNCE;
  return true;
}

// A hit on an animal: the explorer again, blinking, with every heart kept.
function loseForm(walk) {
  losePower(walk);
  walk.safe = SAFE;
  return { lostPower: true };
}

// A hit: one heart less, and a little pop up before the explorer tumbles off the screen.
function die(walk) {
  walk.lives--;
  walk.dying = TUMBLE;
  walk.vy = TUMBLE_SPEED;
  walk.target = null;
  walk.moving = false;
  return { died: true };
}

// The tumble, through the path and off the screen. Then the explorer starts again at the last bush
// reached, blinking, or, with no hearts left, the level is over.
function tumble(walk, dt) {
  walk.dying = Math.max(0, walk.dying - dt);
  walk.vy -= GRAVITY * dt;
  walk.y += walk.vy * dt;
  if (walk.dying) return {};
  if (!walk.lives) return { gameOver: true };
  Object.assign(walk, { x: walk.checkpoint, y: 0, vy: 0, facing: 1, safe: SAFE });
  return { respawn: true };
}

// Try again after the last heart is lost: back at the last bush reached, blinking, with every heart.
// The animals met and the stars caught on this walk stay.
export function tryAgain(walk) {
  losePower(walk);
  Object.assign(walk, { lives: LIVES, dying: 0, x: walk.checkpoint, y: 0, vy: 0, facing: 1, safe: SAFE, target: null, endedAt: null });
}

function catchStars(walk) {
  const body = powerOf(walk)?.body ?? BODY;
  let caught = 0;
  walk.place.stars.forEach((star, index) => {
    if (walk.stars.has(index) || Math.abs(star.x - walk.x) > STAR_REACH || star.y < walk.y || star.y > walk.y + body) return;
    walk.stars.add(index);
    caught++;
  });
  return caught;
}

function clamp(x, length) {
  return Math.min(Math.max(x, EDGE), length - EDGE);
}
