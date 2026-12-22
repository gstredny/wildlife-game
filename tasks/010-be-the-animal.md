# Be the animal

Date: 2026-12-22
Status: in progress

## Intent Contract

George: "my kids don't really want to keep playing this game so how do we make it more fun for the kids
and make them wanna keep coming back". Shown the contract below, he answered: "maybe we can do both the
powers and the graphics. But yeah, focus on the powers first. Can you begin building that?"

Measured before starting: running through all six levels takes 162 s; hearing every card takes 1,240 s.
A card stopped the child about every 2 seconds of running.

### Today the customer/user sees
A child finds an animal, picks its name, sits through facts, then walks 2 seconds to the next card.

### After this change the customer/user should see
- The right name turns them into the animal: the cardinal flies, the anole climbs, the squirrel makes
  giant leaps. The other 8 stay as name cards.
- A hit costs the power before a heart.
- Ranger Mike talks *while* they play.
- Animals are spaced farther apart.

### Smoke test (no code, just clicks)
1. Start Backyard and name the cardinal.
2. Hold jump, fly, and grab the treetop stars.
3. Finish, then replay as the squirrel.

### Out of scope for this contract
The other 5 trails, new animals, new recordings. Better graphics come after the powers.

Kill test: if nobody asks to replay Backyard the next day, stop; don't build the other 57.

Assumptions (George vetoes in one line): an animal picked at the start of a replay stays until a hit,
even when the child names another one (else the cardinal, in the first bush, would undo every pick);
Ranger Mike is cut off when the next card asks its question, so the whole fact is heard in the Field
Guide; the name choices are still text only (reading them aloud needs recordings on George's Mac).

## Done criteria

- [x] `npm test`: all pass, including: naming the cardinal, anole, or squirrel in the Backyard changes the
  explorer, and nowhere else; each power reaches stars the explorer can't; a hit takes the power and no
  heart, the next hit takes a heart; the voice keeps going when the card closes in the Backyard and
  stops on other trails; a replay offers the found animals.
- [x] Each new rule's test seen failing with the rule broken, then passing again.
- [x] A real browser plays the Backyard on desktop and phone with no page errors; screenshots looked at.

## Attempt log

- 2026-12-22, rules: `tests/powers.test.js` failed first (no `src/powers.js`), then passed. The Backyard
  grew from 6,500 to 18,200 long: about 70 s of running instead of 24 s, 5 s between bushes and 10 s after
  each power's bush. Backyard only; the other five trails keep their layout.
- Screens: 5 older screen tests failed, as they should, since replaying the Backyard now asks who to be;
  the tests answer it now. The first card in the Backyard is the cardinal, so its words changed too.
- First look at real screenshots found two problems. Animals picked for a replay started under the walk
  buttons (they start farther along now). Holding jump as the squirrel missed most branches: its leap is
  269 long and the branches were 370 apart. Now 265 apart: from 61 starting points, holding jump lands on
  5.1 of 6 on average and never fewer than 3.
- Broke 19 rules one at a time in a scratch copy (no flapping, no ceiling, no clinging, hit takes a heart,
  powers in the woods, voice stops, no picker, and so on): the tests failed for every one.
- `tools/browser-walk.mjs`: all six trails PASS on desktop, Backyard and woods PASS on a phone, no page
  errors; `tools/browser-seen.mjs phone` PASS. Run in this container's Chromium, not on a real iPhone.
- A recorded clip then showed what the tests had not: ants took the squirrel's power a second after it was
  won, leaving the child nothing to do under six branches. No hazards now until past the first tree after a
  power's bush (test failed first: "ants from 10270 to 9572.5, calm until 10520"). Stars between the
  branches moved up into the leap: 4.2 of 5 caught by holding jump, up from 3.4.

## Review before going live (2026-12-22)

George approved going live. An independent read-only review and my own found no crash, stuck spot, lost
progress, or change to the other five trails. Fixed before the merge, each test seen failing first:

- Holding jump as the cardinal, as its card says to, flew over the stars (1 of 14 caught). Its ceiling is
  400 now, inside the star trail: at least 60% caught by just holding, all of them by steering.
- The tree the anole sits in could not be climbed. Every tree in the Backyard is one to climb now, and a
  climber grabs the trunk from where the card closes.
- On a phone held upright the animal was hidden behind the walk buttons. The path sits above them now, in
  the Backyard. The other trails still have it (the explorer's head shows), as they do in the live game.
- "Fly!" could be off the card on a small phone. It stays pinned in sight. The live game had this on some
  cards too. `tools/browser-walk.mjs` checks it on every card, with new `small` and `upright` screens.
- A double tap on the map picked an animal by accident; the cardinal stood in mid-air at its ceiling; with
  the voice off, a card heard again kept talking after it closed.

Left alone: at 20 frames a second the squirrel lands on fewer branches (3.4 of 6, not 5.2). Not checked: a
real iPhone, the sound by ear.

Live since 2026-12-22 (`96b6dd0`): all 17 changed game files on the site match the reviewed code. The full
Backyard passed in a browser on desktop, phone, small phone, and upright phone. The other five trails drew
the same pixels as the version before, in 60 of 60 pictures.

## After George played it on an iPhone (2026-12-22)

- The animal's name was written over it on the trail before its card asked for the name (0.45 s, then dimly
  behind the card). It was so before this release too. The name now shows only once it is answered. On the
  branch, not live yet.
- "The game feels the same." In his picture he is the explorer at the fourth bush, with four gold paws, so he
  had been the cardinal and lost it. Simulated: a child who dodges half the fire ants spends half of the
  middle of the level (bushes 3 to 7) with no power; with one for 80% of it if any right name gave it back.
- George: "Yes, give the power back and go live." Any right name gives back the last power lost, and the
  card says so. It comes with 1.5 s of blinking: without it, a child who dodges half the ants lost it again
  within 2 s 35% of the time; with it, 9%.
- Also in his picture: a paler green strip under the grass at the bottom of an iPhone's screen. Not fixed.
- Independent review of this change: nothing critical or major. Fixed: on the last heart, a card could say
  "Your power is back!" right before Game over (about 1 walk in 375). Left alone: on a computer, Escape on
  a card still asking hides the name tags until the next right answer; two camera taps within half a
  second can show the name dimly behind the second card.
