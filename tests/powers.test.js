// Being an animal: what each power can do, where it works, and how it is lost.
import test from "node:test";
import assert from "node:assert/strict";
import { cycle, FALL, hazardAt, HAZARDS } from "../src/hazards.js";
import { PLACES } from "../src/places.js";
import { become, POWERS } from "../src/powers.js";
import { CEILING, createWalk, jump, LIVES, SAFE, stepWalk, tryAgain, WALK_SPEED } from "../src/trail.js";

const backyard = PLACES.backyard;
const at = kind => backyard.animals.find(animal => animal.kind === kind).x;
// A walk in the Backyard with every animal met, so no card stops it, as `kind` (or the explorer).
function walkAs(kind, x = at("cardinal")) {
  const walk = createWalk(backyard);
  for (const animal of backyard.animals) walk.met.add(animal.kind);
  if (kind) assert.equal(become(walk, kind), true);
  walk.x = x;
  return walk;
}
// Plays for `seconds`, running `move`, with the jump button held when `held(walk)` says so. Hazards are
// kept off with a long blink, so only the power is tested.
function play(walk, seconds, held = () => true, move = 1) {
  let highest = 0;
  for (let frame = 0; frame < seconds * 60; frame++) {
    walk.safe = 9;
    const holding = held(walk);
    if (holding) jump(walk);
    stepWalk(walk, 1 / 60, move, holding);
    highest = Math.max(highest, walk.y);
  }
  return highest;
}
const caught = (walk, test) => [...walk.stars].filter(index => test(backyard.stars[index])).length;

test("only the Backyard turns children into animals so far, and only three of them", () => {
  assert.deepEqual(backyard.powers, ["cardinal", "anole", "squirrel"]);
  assert.deepEqual(Object.keys(POWERS), backyard.powers);
  for (const [key, place] of Object.entries(PLACES)) if (key !== "backyard") {
    assert.deepEqual(place.powers, [], key);
    assert.deepEqual(place.decks, [], key);
  }
  assert.equal(become(createWalk(PLACES.woods), "squirrel"), false, "the woods squirrel is still only a card");
  assert.equal(become(createWalk(backyard), "dove"), false, "the dove has no power yet");
});

test("the cardinal flies while jump is held, glides down after, and stays on the screen", () => {
  const walk = walkAs("cardinal");
  const highest = play(walk, 4);
  assert.equal(highest, CEILING, "up to the ceiling and no higher");
  const y = walk.y;
  play(walk, 0.5, () => false);
  assert.ok(walk.y < y && walk.y > y - 200, `glides rather than drops (${Math.round(y - walk.y)} down in half a second)`);
  play(walk, 5, () => false, 0);
  assert.equal(walk.vy, 0, "lands");
});

test("the cardinal catches the sky stars, and the explorer can't", () => {
  const sky = star => star.y > 330 && star.x < at("blueJay");
  const total = backyard.stars.filter(sky).length;
  assert.ok(total >= 8, "a trail of stars over the treetops");
  // Holds jump whenever the next star ahead is higher than the bird.
  const chase = walk => (backyard.stars.find((star, index) => sky(star) && !walk.stars.has(index) && star.x > walk.x)?.y ?? 0) > walk.y + 45;
  const bird = walkAs("cardinal");
  play(bird, 9, chase);
  assert.ok(caught(bird, sky) >= total * 0.8, `caught ${caught(bird, sky)} of ${total}`);
  const child = walkAs(null);
  play(child, 11);
  assert.equal(caught(child, sky), 0);
});

test("the anole climbs a tree while jump is held, clings when it is let go, and stands on the branch", () => {
  const deck = backyard.decks.find(each => each.x > at("anole"));
  const walk = walkAs("anole", deck.x - 10);
  play(walk, 0.4);
  assert.ok(walk.climbing && walk.y > 40 && walk.y < deck.h, `on the way up (${Math.round(walk.y)})`);
  const y = walk.y;
  play(walk, 1, () => false, 0);
  assert.equal(walk.y, y, "clings to the trunk");
  play(walk, 2, each => each.y < deck.h, 0);
  assert.equal(walk.y, deck.h, "on the branch");
  assert.equal(walk.climbing, false);
  play(walk, 0.1, () => false);
  assert.equal(walk.y, deck.h, "and it can walk along it");
});

test("letting go of a trunk by walking away drops the anole back to the path", () => {
  const deck = backyard.decks.find(each => each.x > at("anole"));
  const walk = walkAs("anole", deck.x);
  play(walk, 0.4, () => true, 0);
  play(walk, 1, () => false);
  assert.equal(walk.y, 0);
  assert.ok(walk.x > deck.x + 100);
});

test("the squirrel leaps from the path onto a branch, and from branch to branch", () => {
  const decks = backyard.decks.filter(deck => deck.x > at("squirrel") && deck.x < at("cicada"));
  assert.ok(decks.length >= 3);
  const walk = walkAs("squirrel", decks[0].x - 160);
  const landed = new Set();
  for (let frame = 0; frame < 60 * 9; frame++) {
    walk.safe = 9;
    const deck = decks.find(each => walk.y === each.h && Math.abs(each.x - walk.x) < each.w / 2);
    if (deck) landed.add(deck);
    if (!deck || walk.x > deck.x) jump(walk); // leaps from the middle of each branch
    stepWalk(walk, 1 / 60, 1);
  }
  assert.equal(landed.size, decks.length, "landed on every branch in a row");
});

test("a child who only holds jump and right still leaps along the squirrel's branches", () => {
  const decks = backyard.decks.filter(deck => deck.x > at("squirrel") && deck.x < at("cicada"));
  // Whatever moment they start from, not one lucky one: half the branches at worst, most of them usually.
  const landings = [];
  let between = 0;
  for (let start = 100; start <= 600; start += 50) {
    const walk = walkAs("squirrel", at("squirrel") + start - 100);
    const landed = new Set();
    let y = 0;
    for (let frame = 0; frame < 60 * 9; frame++) {
      walk.safe = 9;
      jump(walk);
      stepWalk(walk, 1 / 60, 1, true);
      if (walk.y === decks[0].h && y !== walk.y) landed.add(decks.find(deck => Math.abs(deck.x - walk.x) < deck.w / 2));
      y = walk.y;
    }
    assert.ok(landed.size >= decks.length / 2, `from ${start}: landed on ${landed.size} of ${decks.length}`);
    landings.push(landed.size);
    between += caught(walk, star => star.y > decks[0].h + 100 && star.x > decks[0].x && star.x < decks.at(-1).x);
  }
  const average = landings.reduce((sum, count) => sum + count, 0) / landings.length;
  assert.ok(average >= decks.length * 0.75, `landed on ${average.toFixed(1)} of ${decks.length} on average`);
  assert.ok(between >= landings.length * 5 * 0.75, `caught ${(between / landings.length).toFixed(1)} of the 5 stars between branches on average`);
});

test("the explorer can't reach any branch, even from the top of a log", () => {
  for (const start of [at("cardinal"), at("anole"), at("squirrel")]) {
    const highest = play(walkAs(null, start), 12);
    assert.ok(highest < Math.min(...backyard.decks.map(deck => deck.h)), `reached ${Math.round(highest)}`);
  }
});

// The explorer or animal with the first fire ants right in front.
function facingAnts(kind) {
  const [lane] = backyard.lanes;
  const walk = walkAs(kind);
  walk.time = 10 * cycle(lane) + FALL + 40 / HAZARDS[lane.kind].speed - lane.offset;
  walk.x = hazardAt(lane, walk.time).x - 100;
  return walk;
}

for (const kind of [...backyard.powers]) {
  test(`a hit takes the ${kind}'s power, not a heart; the next one takes a heart`, () => {
    const walk = facingAnts(kind);
    const results = [];
    for (let frame = 0; frame < 60 && walk.form; frame++) results.push(stepWalk(walk, 1 / 60, 1));
    assert.equal(results.filter(result => result.lostPower).length, 1);
    assert.equal(results.filter(result => result.died).length, 0);
    assert.equal(walk.form, null, "the explorer again");
    assert.equal(walk.lives, LIVES);
    assert.equal(walk.safe, SAFE, "blinking");
    let died = false;
    for (let frame = 0; frame < 60 * 40 && !died; frame++) died = Boolean(stepWalk(walk, 1 / 60, 0).died);
    assert.ok(died);
    assert.equal(walk.lives, LIVES - 1);
  });
}

test("naming another animal changes the child, but one picked at the start stays until a hit", () => {
  const named = walkAs("cardinal");
  assert.equal(become(named, "anole"), true);
  assert.equal(named.form, "anole");
  const picked = createWalk(backyard);
  assert.equal(become(picked, "squirrel", true), true);
  assert.equal(become(picked, "cardinal"), false);
  assert.equal(picked.form, "squirrel");
  const [lane] = backyard.lanes;
  picked.time = 10 * cycle(lane) + FALL + 1 - lane.offset;
  picked.x = hazardAt(lane, picked.time).x;
  for (const animal of backyard.animals) picked.met.add(animal.kind);
  assert.ok(stepWalk(picked, 1 / 60).lostPower);
  assert.equal(become(picked, "cardinal"), true, "after a hit, naming works again");
});

test("Try again starts as the explorer, and animals still hop logs on a walk to a tapped spot", () => {
  const walk = walkAs("squirrel");
  walk.lives = 0;
  tryAgain(walk);
  assert.equal(walk.form, null);
  for (const kind of backyard.powers) {
    const [log] = backyard.logs;
    const tapped = walkAs(kind, log.x - 200);
    tapped.target = { x: log.x + 200, animal: null };
    for (let frame = 0; frame < 60 * 5 && tapped.target; frame++) stepWalk(tapped, 1 / 60);
    assert.equal(tapped.x, log.x + 200, kind);
  }
});

test("there is more running than stopping: at least four seconds between cards, ten after a power", () => {
  backyard.animals.slice(1).forEach((animal, index) => {
    const before = backyard.animals[index];
    const seconds = (animal.x - before.x) / WALK_SPEED;
    assert.ok(seconds >= (POWERS[before.kind] ? 10 : 4), `${before.kind} to ${animal.kind}: ${seconds.toFixed(1)} s`);
  });
});

test("a new power gets time to be enjoyed: no hazard comes near its bush or the first tree after it", () => {
  for (const kind of backyard.powers) {
    const first = backyard.decks.find(deck => deck.x > at(kind));
    const calm = kind === "cardinal" ? at("blueJay") - 260 : first.x + first.w / 2;
    for (const lane of backyard.lanes) {
      assert.ok(lane.from < at(kind) - 100 || lane.to > calm, `${kind}: ants from ${lane.from} to ${lane.to}, calm until ${calm}`);
    }
  }
});

test("trees and stars keep clear of the bushes and the goal flag", () => {
  for (const deck of backyard.decks) {
    for (const animal of backyard.animals) assert.ok(Math.abs(deck.x - animal.x) > deck.w / 2 + 80, `${animal.kind}'s bush is hidden`);
    for (const log of backyard.logs) assert.ok(Math.abs(deck.x - log.x) > (deck.w + log.w) / 2, "a log is under a branch");
  }
  for (const star of backyard.stars) assert.ok(star.x > 0 && star.x < backyard.length && star.y < CEILING + 60);
});
