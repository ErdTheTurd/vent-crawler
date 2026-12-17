import type { CharacterData } from '../character/types';
import { composePortrait } from '../character/parts';
import { FLASHLIGHT_RANGE, FOV } from '../game/constants';
import { cellAt, isSolid } from '../game/map';
import type { Cell, Enemy, Player, VentMap } from '../game/types';
import type { RemotePeer } from '../net/types';
import { drawTextCentered } from './font';
import { sampleTex, texColor, TEX, type WallTex } from './textures';

export interface RayHit {
  dist: number;
  wallX: number;
  side: number;
  cell: Cell;
  id: number;
}

export function castRay(map: VentMap, px: number, py: number, angle: number, maxDist: number): RayHit {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  let mapX = Math.floor(px);
  let mapY = Math.floor(py);
  const deltaDistX = Math.abs(1 / (cos || 1e-6));
  const deltaDistY = Math.abs(1 / (sin || 1e-6));
  let stepX = 0;
  let stepY = 0;
  let sideDistX = 0;
  let sideDistY = 0;
  if (cos < 0) {
    stepX = -1;
    sideDistX = (px - mapX) * deltaDistX;
  } else {
    stepX = 1;
    sideDistX = (mapX + 1 - px) * deltaDistX;
  }
  if (sin < 0) {
    stepY = -1;
    sideDistY = (py - mapY) * deltaDistY;
  } else {
    stepY = 1;
    sideDistY = (mapY + 1 - py) * deltaDistY;
  }
  let hit = false;
  let side = 0;
  let dist = maxDist;
  let cell: Cell = 1;
  for (let i = 0; i < 64; i++) {
    if (sideDistX < sideDistY) {
      sideDistX += deltaDistX;
      mapX += stepX;
      side = 0;
    } else {
      sideDistY += deltaDistY;
      mapY += stepY;
      side = 1;
    }
    cell = cellAt(map, mapX + 0.5, mapY + 0.5) as Cell;
    if (isSolid(cell)) {
      hit = true;
      break;
    }
  }
  if (hit) {
    dist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
    dist = Math.max(0.0001, dist);
  }
  const wallX = side === 0 ? py + dist * sin : px + dist * cos;
  const frac = wallX - Math.floor(wallX);
  return { dist, wallX: frac, side, cell, id: mapY * map.w + mapX };
}

function wallTex(cell: number, id: number): WallTex {
  if (cell === 2) return TEX.grate;
  if (cell === 3) return TEX.rivet;
  if (cell === 5) return TEX.fan;
  const variant = ((id * 17) ^ (id >> 3)) & 7;
  if (variant === 0) return TEX.light;
  if (variant === 1 || variant === 2) return TEX.rivet;
  if (variant === 3) return TEX.fan;
  if (variant === 4 || variant === 5) return TEX.wallAlt;
  return TEX.wall;
}

export function renderView(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  map: VentMap,
  player: Player,
  enemies: Enemy[],
  flash: number,
  remotes: RemotePeer[] = [],
): void {
  ctx.fillStyle = '#0a0a14';
  ctx.fillRect(0, 0, w, h);
  const pitchOff = Math.floor(player.pitch * h * 1.8);
  const halfH = Math.floor(h / 2) + pitchOff;
  const zbuf = new Float32Array(w);

  for (let col = 0; col < w; col++) {
    const camX = (2 * col) / w - 1;
    const angle = player.angle + Math.atan(camX * Math.tan(FOV / 2));
    const hit = castRay(map, player.x, player.y, angle, FLASHLIGHT_RANGE);
    zbuf[col] = hit.dist;
    const dist = hit.dist;
    const lineH = Math.min(h * 2, Math.floor((h * 0.85) / dist));
    const drawStart = Math.max(0, -lineH / 2 + halfH);
    const drawEnd = Math.min(h, lineH / 2 + halfH);
    const tex = wallTex(hit.cell, hit.id);
    const shade = Math.max(0.15, 1 - dist / FLASHLIGHT_RANGE) * (hit.side ? 0.82 : 1);
    const flashBoost = flash > 0 ? 1.2 : 1;
    for (let y = Math.floor(drawStart); y < drawEnd; y++) {
      const v = (y - (-lineH / 2 + halfH)) / lineH;
      const ch = sampleTex(tex, hit.wallX, v);
      ctx.fillStyle = texColor(ch, shade * flashBoost);
      ctx.fillRect(col, y, 1, 1);
    }
    const ceilStart = 0;
    const ceilEnd = Math.floor(drawStart);
    for (let y = ceilStart; y < ceilEnd; y++) {
      const v = y / halfH;
      const ch = sampleTex(TEX.ceil, (col / w) * 2, v * 0.5);
      ctx.fillStyle = texColor(ch, 0.45 * (1 - v * 0.3));
      ctx.fillRect(col, y, 1, 1);
    }
    const floorStart = Math.floor(drawEnd);
    for (let y = floorStart; y < h; y++) {
      const v = (y - halfH) / (h - halfH);
      const ch = sampleTex(TEX.floor, (col / w) * 2 + player.x * 0.1, v * 0.8 + player.y * 0.1);
      const fd = dist * 0.4 + v * 3;
      const sh = Math.max(0.2, 1 - fd / FLASHLIGHT_RANGE);
      ctx.fillStyle = texColor(ch, sh);
      ctx.fillRect(col, y, 1, 1);
    }
  }

  drawSprites(ctx, w, h, map, player, enemies, remotes, zbuf, halfH);
}

interface WorldSprite {
  x: number;
  y: number;
  dist: number;
  kind: 'pickup' | 'exit' | 'rat' | 'drone' | 'peer';
  peer?: RemotePeer;
}

function drawSprites(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  map: VentMap,
  player: Player,
  enemies: Enemy[],
  remotes: RemotePeer[],
  zbuf: Float32Array,
  halfH: number,
): void {
  const sprites: WorldSprite[] = [];
  for (let iy = 0; iy < map.h; iy++) {
    for (let ix = 0; ix < map.w; ix++) {
      const c = map.cells[iy * map.w + ix]!;
      if (c === 7 || c === 8) {
        sprites.push({ x: ix + 0.5, y: iy + 0.5, dist: 0, kind: c === 7 ? 'pickup' : 'exit' });
      }
    }
  }
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    sprites.push({ x: e.x, y: e.y, dist: 0, kind: e.kind });
  }
  for (const p of remotes) {
    sprites.push({ x: p.x, y: p.y, dist: 0, kind: 'peer', peer: p });
  }
  for (const s of sprites) {
    s.dist = (player.x - s.x) ** 2 + (player.y - s.y) ** 2;
  }
  sprites.sort((a, b) => b.dist - a.dist);

  const dirX = Math.cos(player.angle);
  const dirY = Math.sin(player.angle);
  const planeX = -dirY * 0.66;
  const planeY = dirX * 0.66;

  for (const s of sprites) {
    const spriteX = s.x - player.x;
    const spriteY = s.y - player.y;
    const invDet = 1 / (planeX * dirY - dirX * planeY);
    const transformX = invDet * (dirY * spriteX - dirX * spriteY);
    const transformY = invDet * (-planeY * spriteX + planeX * spriteY);
    if (transformY <= 0.1) continue;
    const spriteScreenX = Math.floor((w / 2) * (1 + transformX / transformY));
    const isPeer = s.kind === 'peer';
    const spriteH = Math.abs(Math.floor((h * (isPeer ? 1.45 : 1)) / transformY));
    const drawStartY = Math.floor(-spriteH * (isPeer ? 0.55 : 0.5) + halfH);
    const spriteW = isPeer ? Math.max(8, Math.floor(spriteH * 0.55)) : spriteH;
    const drawStartX = -spriteW / 2 + spriteScreenX;
    const bm = isPeer && s.peer ? peerBitmap(s.peer.character) : spriteBitmap(s.kind);
    const sh = Math.max(0.25, 1 - transformY / FLASHLIGHT_RANGE);
    for (let stripe = 0; stripe < spriteW; stripe++) {
      const sx = Math.floor((stripe / spriteW) * bm[0]!.length);
      const col = Math.floor(stripe + drawStartX);
      if (col < 0 || col >= w) continue;
      if (transformY >= zbuf[col]!) continue;
      for (let row = 0; row < bm.length; row++) {
        const ch = bm[row]![sx];
        if (!ch || ch === '.') continue;
        const py = Math.floor(drawStartY + (row / bm.length) * spriteH);
        if (py < 0 || py >= h) continue;
        ctx.fillStyle = texColor(ch, sh);
        ctx.fillRect(col, py, 1, 1);
      }
    }
    if (isPeer && s.peer) {
      const tagY = Math.max(2, Math.floor(drawStartY) - 9);
      if (transformY < FLASHLIGHT_RANGE * 0.95) {
        drawTextCentered(ctx, s.peer.name.slice(0, 8), spriteScreenX, tagY, 'y', 1, '1');
      }
    }
  }
}

const peerCache = new Map<string, string[]>();

function peerCacheKey(ch: CharacterData): string {
  return `${ch.skin}${ch.hairStyle}${ch.hairColor}${ch.top}${ch.pants}${ch.accessory}`;
}

function peerBitmap(ch: CharacterData): string[] {
  const key = peerCacheKey(ch);
  let cached = peerCache.get(key);
  if (cached) return cached;
  cached = composePortrait(ch);
  peerCache.set(key, cached);
  return cached;
}

function spriteBitmap(kind: string): string[] {
  if (kind === 'rat') {
    return [
      '..KKkkKK..',
      '.KkkkkkkK.',
      'KkKkkKkkKk',
      'KkknnkkkKk',
      '.KkkkkkkK.',
    ];
  }
  if (kind === 'drone') {
    return [
      '..yyyyyy..',
      '.yYYYYYYy.',
      'yYrYYYYrYy',
      'yYYYYYYYYy',
      'yYYYbbYYYy',
    ];
  }
  if (kind === 'pickup') {
    return ['...yyyy...', '..yYYYy..', '.yYbbYYy.', '.ybbbbYy.'];
  }
  return ['..GGGG..', '.GggggG.', 'GggggggG', '.GggggG.'];
}
