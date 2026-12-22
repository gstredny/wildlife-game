// Being an animal: what each power can do, where it works, and how it is lost.
import test from "node:test";
import assert from "node:assert/strict";
import { cycle, FALL, hazardAt, HAZARDS } from "../src/hazards.js";
import { viewFor } from "../src/layout.js";
import { PLACES } from "../src/places.js";
import { GROUND } from "../src/scenery.js";
import { become, losePower, POWERS } from "../src/powers.js";
import { answer, CEILING, createWalk, jump, LIVES, SAFE, SPOT, stepWalk, tryAgain, WALK_SPEED } from "../src/trail.js";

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
  assert.equal(highest, POWERS.cardinal.ceiling, "up to its ceiling and no higher");
  assert.ok(highest <= CEILING);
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

test("a child who just holds jump as the cardinal, as the card says to, flies through most of the sky stars", () => {
  const sky = star => star.y > 330;
  const total = backyard.stars.filter(star => sky(star) && star.x < at("blueJay")).length;
  const walk = walkAs("cardinal");
  play(walk, 9);
  assert.ok(caught(walk, sky) >= total * 0.6, `caught ${caught(walk, sky)} of ${total}`);
  assert.ok(caught(walk, sky) < total, "with some left for a child who steers");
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

test("the anole can climb the tree it was found in, right where its card closes, by holding jump alone", () => {
  for (const side of [-1, 1]) {
    const walk = walkAs("anole", at("anole") + side * (SPOT - 1));
    const highest = play(walk, 2, () => true, 0);
    assert.ok(highest > 255, `up on the branch, coming from ${side < 0 ? "the left" : "the right"} (${Math.round(highest)})`);
    assert.equal(caught(walk, star => star.x === at("anole")), 1, "and the star over it, still holding jump");
  }
});

test("every tree standing in the Backyard can be climbed", () => {
  assert.deepEqual(backyard.trees, [], "no tree that is only scenery");
  for (const deck of backyard.decks) {
    const walk = walkAs("anole", deck.x - 20);
    play(walk, 2, each => each.y < deck.h, 0);
    assert.equal(walk.y, deck.h, `the tree at ${deck.x}`);
  }
});

test("on a phone held upright the child is above the walk buttons, and sideways nothing moves", () => {
  // The buttons are 96 px tall, 34 px up on an iPhone with no home button.
  for (const [width, height] of [[375, 548], [390, 664], [390, 844], [430, 932]]) {
    const view = viewFor(width, height, 0, 0, true);
    const feet = height - (GROUND.path - view.top) * view.scale;
    assert.ok(feet >= 130, `${width}x${height}: feet ${Math.round(feet)} px up`);
    assert.ok((GROUND.path - 600 - view.top) * view.scale > 0, "with room to fly");
  }
  assert.deepEqual(viewFor(844, 390, 0, 0, true), viewFor(844, 390, 0, 0));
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

test("any right name gives back the last power lost, with a moment safe from ants", () => {
  const walk = walkAs(null);
  assert.equal(answer(walk, "dove"), null, "nothing to give back yet");
  assert.equal(walk.form, null);
  assert.equal(answer(walk, "anole"), "anole");
  assert.equal(answer(walk, "dove"), null, "nothing changes for a child who still has a power");
  assert.equal(walk.form, "anole");
  assert.equal(walk.safe, 0);
  losePower(walk);
  assert.equal(answer(walk, "dove"), "anole");
  assert.equal(walk.form, "anole");
  assert.equal(walk.safe, SAFE, "blinking");
  losePower(walk);
  assert.equal(answer(walk, "squirrel"), "squirrel", "a power animal gives its own power");
  losePower(walk);
  assert.equal(answer(walk, "toad"), "squirrel", "the last one, not the first");
});

test("a power given back takes a hit like any other, and comes back after Try again too", () => {
  const walk = facingAnts("cardinal");
  losePower(walk);
  answer(walk, "blueJay");
  walk.safe = 0;
  let lost = 0;
  for (let frame = 0; frame < 60 && walk.form; frame++) if (stepWalk(walk, 1 / 60, 1).lostPower) lost++;
  assert.equal(lost, 1);
  assert.equal(walk.lives, LIVES);
  walk.lives = 0;
  tryAgain(walk);
  assert.equal(walk.form, null, "the explorer again");
  walk.lives = 0;
  assert.equal(answer(walk, "blueJay"), null, "no promise of a power right before Game over");
  tryAgain(walk);
  assert.equal(answer(walk, "blueJay"), "cardinal");
});

test("a picked animal comes back too, and nothing comes back on a new walk or on the other trails", () => {
  const picked = walkAs(null);
  become(picked, "squirrel", true);
  assert.equal(answer(picked, "cardinal"), null, "the pick stays");
  assert.equal(picked.form, "squirrel");
  losePower(picked);
  assert.equal(answer(picked, "dove"), "squirrel");
  assert.equal(answer(walkAs(null), "dove"), null);
  assert.equal(answer(createWalk(PLACES.woods), "squirrel"), null);
});

test("Try again starts as the explorer, and animals still hop logs on a walk to a tapped spot", () => {
  const walk = walkAs("squirrel");
  walk.lives = 0;
  tryAgain(walk);
  assert.equal(walk.form, null);
  for (const kind of backyard.powers) for (const log of backyard.logs) for (const way of [-1, 1]) {
    const tapped = walkAs(kind, log.x - way * 200);
    tapped.target = { x: log.x + way * 200, animal: null };
    for (let frame = 0; frame < 60 * 5 && tapped.target; frame++) {
      tapped.safe = 9;
      stepWalk(tapped, 1 / 60);
    }
    assert.equal(tapped.x, log.x + way * 200, `${kind} over the log at ${log.x}`);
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
    // An animal's own tree is drawn behind its bush; any other tree would hide it.
    if (!deck.home) for (const animal of backyard.animals) assert.ok(Math.abs(deck.x - animal.x) > deck.w / 2 + 80, `${animal.kind}'s bush is hidden`);
    for (const log of backyard.logs) assert.ok(Math.abs(deck.x - log.x) > (deck.w + log.w) / 2, "a log is under a branch");
  }
  for (const star of backyard.stars) assert.ok(star.x > 0 && star.x < backyard.length && star.y < CEILING + 60);
});
