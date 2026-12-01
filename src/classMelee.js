import { hasLineOfSight } from './world.js';

// The same world-space footprint drives contact and the cast's visible edge.
export function classMeleeReach(actor, radius, color, aim = null, halfAngleDegrees = 0) {
  return {
    kind: 'classMeleeReach', layer: 'behind', ttl: .36,
    x: actor.x, y: actor.y, radius, color,
    halfAngle: halfAngleDegrees * Math.PI / 180,
    angle: aim ? Math.atan2(aim.y, aim.x) : 0
  };
}

export function classMeleeTargets(world, reach, maxHits) {
  const candidates = [];
  for (const enemy of world.enemies || []) {
    if (!enemy || !(enemy.hp > 0) || enemy.dead || enemy.remove || enemy.friendly ||
        enemy.arenaDormant || enemy.invulnerable || enemy.veyreignTransform != null) continue;
    const dx = enemy.x - reach.x, dy = enemy.y - reach.y;
    const distance = Math.hypot(dx, dy);
    const padding = Math.max(0, enemy.radius ?? enemy.r ?? 12);
    if (distance > reach.radius + padding) continue;
    const heading = Math.atan2(dy, dx) - reach.angle;
    const offset = Math.abs(Math.atan2(Math.sin(heading), Math.cos(heading)));
    if (reach.halfAngle && offset > reach.halfAngle) {
      // Outside the sector, the closest point lies on its nearer radial edge.
      const excess = offset - reach.halfAngle;
      const along = distance * Math.cos(excess), across = distance * Math.sin(excess);
      const edge = Math.max(0, Math.min(reach.radius, along));
      if (Math.hypot(along - edge, across) > padding) continue;
    }
    if (world.tiles?.length && !hasLineOfSight(world, reach.x, reach.y, enemy.x, enemy.y, {startSkip: 1, endSkip: 1})) continue;
    candidates.push({ enemy, score: distance + (reach.halfAngle ? offset * 12 : 0) });
  }
  return candidates.sort((a, b) => a.score - b.score).slice(0, maxHits);
}
