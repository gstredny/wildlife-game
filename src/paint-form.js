// Draws the animal the child is being: flying with flapping wings, climbing a trunk head up, or leaping.
// Feet at (0, 0), facing right. Also the puff of smoke when the child changes.
import { PAINTERS } from "./painters.js";
import { powerOf } from "./powers.js";
import { floorAt } from "./trail.js";

export function paintForm(context, walk) {
  const { form, time, vy, x, y, climbing, moving } = walk;
  const { size, fly } = powerOf(walk);
  const aloft = vy !== 0 || y > floorAt(walk, x); // a flier hovers at its ceiling
  if (climbing) {
    // Head up, belly to the trunk.
    context.translate(size * 0.29, -size * 0.55);
    context.rotate(-Math.PI / 2);
    return PAINTERS[form](context, size, time, { walking: true });
  }
  if (aloft) {
    // Nose up on the way up, down on the way down, turning about the middle of the body.
    context.translate(0, -size * 0.45);
    context.rotate(Math.max(-0.45, Math.min(0.35, -vy / (fly ? 900 : 2200))));
    context.translate(0, size * 0.45);
  }
  const flying = fly && aloft;
  // Quick beats going up and hovering; wings held out on the way down.
  const flap = vy >= 0 ? Math.sin(time * 22) : 0.55 + Math.sin(time * 5) * 0.12;
  PAINTERS[form](context, size, time, { walking: moving, flying, flap });
}

const PUFF = 0.55; // seconds

// A quick puff of smoke with gold sparks, over the child as they change.
export function paintPuff(context, walk) {
  if (walk.changedAt === null) return;
  const age = (walk.time - walk.changedAt) / PUFF;
  if (age < 0 || age >= 1) return;
  context.save();
  context.globalAlpha = 1 - age;
  for (let index = 0; index < 8; index++) {
    const angle = index * Math.PI / 4;
    const reach = 20 + age * 60;
    context.fillStyle = "#fff";
    context.beginPath();
    context.arc(Math.cos(angle) * reach, -60 + Math.sin(angle) * reach, 26 * (1 - age * 0.5), 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#ffd84d";
    context.beginPath();
    context.arc(Math.cos(angle + 0.4) * reach * 1.6, -60 + Math.sin(angle + 0.4) * reach * 1.6, 6, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}
