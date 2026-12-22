import { layCourse, layPowerCourse, spreadOut } from './course.js';
import { HAZARDS } from './hazards.js';
// Six places to explore around Katy and on a trip to the Texas coast.
// Entries are [species, drawing size, lane]. A shared species counts once in the Field Guide.
// `hazard` is what comes at the explorer there (see hazards.js). `powers` are the animals a child turns
// into by naming them there (see powers.js); such a place is longer, with trees to get up into.
const HABITATS = {
  swamp: {
    name: 'Swamp Boardwalk', theme: 'swamp', hazard: 'mosquito',
    blurb: 'Bullfrogs, wood ducks, and night herons among the cypress trees',
    roster: [
      ['bullfrog', 74], ['nightHeron', 100], ['woodDuck', 83], ['leopardFrog', 63],
      ['slider', 70], ['dragonfly', 62, 'air'], ['heron', 132], ['ibis', 72],
      ['spoonbill', 92], ['watersnake', 78], ['whistlingDuck', 86], ['crawfish', 70],
      ['cottonmouth', 84], ['alligator', 30]
    ]
  },
  bayou: {
    name: 'Bayou Trail', theme: 'bayou', hazard: 'acorn',
    blurb: 'Water birds, playful otters, coyotes, and white-tailed deer',
    roster: [
      ['cicada', 46, 'tree'], ['heron', 132], ['ibis', 72], ['spoonbill', 92],
      ['alligator', 30], ['egret', 125], ['kingfisher', 75, 'air'], ['redwing', 70],
      ['nutria', 80], ['riverOtter', 80], ['freeTailedBat', 52, 'air'], ['coyote', 82], ['hog', 70], ['deer', 150]
    ]
  },
  woods: {
    name: 'Woodland Walk', theme: 'woods', hazard: 'pinecone',
    blurb: 'Shady oaks, woodpeckers, armadillos, and a watchful owl',
    roster: [
      ['squirrel', 82, 'tree'], ['woodpecker', 78, 'tree'], ['boxTurtle', 68],
      ['armadillo', 90], ['raccoon', 95], ['houstonToad', 52], ['opossum', 90], ['barredOwl', 110, 'tree'],
      ['bobcat', 95], ['coyote', 82], ['deer', 150]
    ]
  },
  backyard: {
    name: 'Backyard Safari', theme: 'backyard', hazard: 'fireAnts', powers: ['cardinal', 'anole', 'squirrel'],
    blurb: 'Meet the birds, butterflies, and little creatures next door',
    roster: [
      ['cardinal', 75, 'tree'], ['blueJay', 78, 'tree'], ['mockingbird', 76],
      ['dove', 78], ['grackle', 80], ['hummingbird', 48, 'air'], ['anole', 60, 'tree'],
      ['monarch', 56, 'air'], ['toad', 61], ['squirrel', 82], ['cicada', 46, 'tree']
    ]
  },
  prairie: {
    name: 'Katy Prairie', theme: 'prairie', hazard: 'tumbleweed',
    blurb: 'Prairie chickens, snow geese, cranes, and soaring hawks',
    roster: [
      ['rabbit', 83], ['meadowlark', 78], ['attwaterChicken', 80], ['killdeer', 70], ['kestrel', 78, 'perch'],
      ['snowGoose', 88], ['scissortail', 70, 'perch'], ['whiteTailedHawk', 112, 'perch'], ['hawk', 115, 'perch'],
      ['caracara', 108], ['monarch', 56, 'air'], ['sandhillCrane', 140], ['armadillo', 90], ['coyote', 82], ['deer', 150]
    ]
  },
  gulf: {
    name: 'Gulf Shore', theme: 'gulf', hazard: 'beachBall',
    blurb: 'A Galveston day trip: pelicans, sandpipers, crabs, and sea turtles',
    roster: [
      ['pelican', 118], ['gull', 77], ['tern', 67], ['avocet', 106],
      ['plover', 61], ['crab', 58], ['seaTurtle', 120], ['egret', 125], ['spoonbill', 92]
    ]
  }
};

// These stay put instead of wandering along the trail.
const STILL = new Set(['alligator', 'cottonmouth', 'watersnake', 'boxTurtle', 'slider', 'seaTurtle']);

function makePlace(key, habitat) {
  const { roster, powers = [] } = habitat;
  const powerIndexes = roster.flatMap(([kind], index) => powers.includes(kind) ? [index] : []);
  const spots = powers.length ? spreadOut(roster.length, powerIndexes) : roster.map((_, index) => 650 + index * 520);
  const animals = roster.map(([kind, size, lane = 'back'], index) => ({
    kind, size, lane, x: spots[index],
    ...(lane === 'back' && !STILL.has(kind)
      ? { roam: 35, period: 17 + index % 5 * 3 } : {})
  }));
  const length = animals.at(-1).x + 650;
  // Where children can be a climber, every tree is one to climb (see course.js), not only scenery.
  const trees = powers.length ? [] : [...new Set([
    ...(key === 'gulf' || key === 'prairie' ? [] : [280, length - 300]),
    ...animals.filter(animal => animal.lane === 'tree').map(animal => animal.x),
    ...(key === 'woods' ? animals.map(animal => animal.x - 140) : [])
  ])].sort((a, b) => a - b);
  // The alligator basks on a mud bar; places without water have `water: null`.
  const bar = animals.find(animal => animal.kind === 'alligator')?.x;
  const water = key === 'swamp' || key === 'gulf' ? { from: 150, to: length - 150, bar }
    : key === 'bayou' ? { from: 950, to: 5530, bar } : null;
  return {
    name: habitat.name, theme: habitat.theme, blurb: habitat.blurb,
    welcome: `Welcome to ${habitat.name}! I'm Ranger Mike. ${animals.length} animals are hiding here. Run to each question mark to find them, and jump over the ${HAZARDS[habitat.hazard].name}!`,
    ranger: `You found every animal in ${habitat.name}! You're a Junior Ranger!`,
    length, trees, water, animals, powers, decks: [],
    ...(powers.length ? layPowerCourse(animals, habitat.hazard, powers) : layCourse(animals, habitat.hazard))
  };
}
export const PLACES = Object.fromEntries(Object.entries(HABITATS).map(([key, habitat]) => [key, makePlace(key, habitat)]));
export function placeKinds(place) {
  return [...new Set(place.animals.map(animal => animal.kind))];
}
