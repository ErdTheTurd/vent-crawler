import { cellAt, isSolid, tryMove } from './map';
import type { Enemy, Player, VentMap } from './types';

const RAT_SPEED = 0.55;
const DRONE_SPEED = 0.38;
export function updateEnemies(map: VentMap, enemies: Enemy[], player: Player, dt: number): number {
  let damage = 0;
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy);
  e.alert = Math.max(0, e.alert - dt * 0.5);
  if (dist < 4.2) e.alert = 1;
  if (e.kind === 'drone' && e.patrol) {
    e.patrol.t += dt * 0.35;
    const t = (Math.sin(e.patrol.t) + 1) * 0.5;
    const tx = e.patrol.ax + (e.patrol.bx - e.patrol.ax) * t;
    const ty = e.patrol.ay + (e.patrol.by - e.patrol.ay) * t;
    const mx = tx - e.x;
    const my = ty - e.y;
    const ml = Math.hypot(mx, my) || 1;
    const step = DRONE_SPEED * dt;
    const moved = tryMove(map, e.x, e.y, e.x + (mx / ml) * step, e.y + (my / ml) * step, 0.12);
    e.x = moved.x;
    e.y = moved.y;
    e.angle = Math.atan2(my, mx);
    if (e.alert > 0.6 && dist < 6) {
      const chase = tryMove(map, e.x, e.y, e.x + (dx / dist) * step * 1.2, e.y + (dy / dist) * step * 1.2, 0.12);
      e.x = chase.x;
      e.y = chase.y;
    }
    if (dist < 0.35) damage += dt * 0.9;
  } else if (e.kind === 'rat') {
    if (e.alert > 0.3 && dist > 0.25 && dist < 8) {
      const step = RAT_SPEED * dt * (0.6 + e.alert * 0.5);
      const moved = tryMove(map, e.x, e.y, e.x + (dx / dist) * step, e.y + (dy / dist) * step, 0.1);
      e.x = moved.x;
      e.y = moved.y;
      e.angle = Math.atan2(dy, dx);
    }
    if (dist < 0.28) damage += dt * 1.1;
    }
  }
  return damage;
}

export function enemyAt(enemies: Enemy[], x: number, y: number, r: number): Enemy | null {
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    if (Math.hypot(e.x - x, e.y - y) < r) return e;
  }
  return null;
}

export function lineOfSight(map: VentMap, x0: number, y0: number, x1: number, y1: number): boolean {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    const c = cellAt(map, x, y);
    if (isSolid(c) && c !== 2) return false;
  }
  return true;
}