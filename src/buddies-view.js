// "Who do you want to be?": before playing a place with powers again, a big picture button for the
// explorer and for each of its power animals already found. One not found yet is a dark shape.
import { ANIMALS } from "./animals.js";
import { silhouette } from "./guide-view.js";
import { paintExplorer } from "./paint-explorer.js";
import { BOXES, PAINTERS } from "./painters.js";
import { POWERS } from "./powers.js";

export function fillBuddies(box, place, found, onPick) {
  const button = (kind, picture, name, does) => {
    const button = document.createElement("button");
    button.type = "button";
    button.id = `buddy-${kind ?? "explorer"}`;
    button.className = "buddy";
    const label = document.createElement("strong");
    label.textContent = name;
    const power = document.createElement("span");
    power.textContent = does;
    button.append(picture, label, power);
    button.addEventListener("click", () => onPick(kind));
    return button;
  };
  box.replaceChildren(
    button(null, portrait(context => paintExplorer(context, 160, 0, {}), 120), "Explorer", "Runs"),
    ...place.powers.map(kind => {
      if (found.has(kind)) return button(kind, animalPortrait(kind), ANIMALS[kind].name, POWERS[kind].does);
      const missing = button(kind, silhouette(kind), "Not found yet", "?");
      missing.disabled = true;
      return missing;
    })
  );
}

function animalPortrait(kind) {
  const { left, right, top } = BOXES[kind];
  const size = Math.min(210 / (right - left), 150 / -top);
  return portrait(context => PAINTERS[kind](context, size, 0, {}), 120 - (left + right) / 2 * size);
}

function portrait(paint, x) {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 180;
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  context.translate(x, 170);
  paint(context);
  return canvas;
}
