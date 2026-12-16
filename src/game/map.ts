import type { Cell, VentMap } from './types';

export function cellAt(map: VentMap, x: number, y: number): Cell {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= map.w || iy >= map.h) return 1;
  return map.cells[iy * map.w + ix] ?? 1;
}

export function isSolid(c: Cell): boolean {
  return c === 1 || c === 2 || c === 3;
}

export function blocksMove(map: VentMap, x: number, y: number): boolean {
  const c = cellAt(map, x, y);
  if (c === 3) return true;
  return c === 1 || c === 2;
}

export function tryMove(map: VentMap, x: number, y: number, nx: number, ny: number, r: number): { x: number; y: number } {
  let ox = nx;
  let oy = ny;
  if (!collides(map, ox, y, r)) x = ox;
  else ox = x;
  if (!collides(map, x, oy, r)) y = oy;
  else oy = y;
  if (!collides(map, ox, oy, r)) {
    x = ox;
    y = oy;
  }
  return { x, y };
}

function collides(map: VentMap, x: number, y: number, r: number): boolean {
  const pts = [
    [x - r, y - r],
    [x + r, y - r],
    [x - r, y + r],
    [x + r, y + r],
    [x, y - r],
    [x, y + r],
    [x - r, y],
    [x + r, y],
  ];
  for (const [px, py] of pts) {
    if (blocksMove(map, px, py)) return true;
  }
  return false;
}