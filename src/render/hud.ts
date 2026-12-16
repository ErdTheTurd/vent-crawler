import { composeHands } from '../character/parts';
import type { CharacterData } from '../character/types';
import { drawBitmap } from './bitmap';
import { drawText, wrapLines } from './font';
import { pal } from './palette';

/** Hands sit low; leave room for the story box above them. */
export const HANDS_RESERVE = 40;

export function drawHands(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  character: CharacterData,
  crawlPhase: number,
): void {
  const hands = composeHands(character.skin, character.top);
  const bob = Math.sin(crawlPhase) * 1.5;
  const scale = 2;
  const hw = (hands[0]?.length ?? 72) * scale;
  const hh = hands.length * scale;
  drawBitmap(ctx, hands, Math.floor(w / 2 - hw / 2), Math.floor(h - hh - 2 + bob), scale);
  if (character.accessory === 'headlamp') {
    ctx.fillStyle = pal('Y');
    ctx.globalAlpha = 0.07;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
}

export function drawTextBox(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
): void {
  const maxChars = Math.floor((w - 32) / 6);
  const lines = wrapLines(text, Math.max(12, maxChars));
  const boxW = Math.min(w - 16, Math.max(...lines.map((l) => l.length * 6)) + 16);
  const boxH = lines.length * 10 + 12;
  const bx = Math.floor((w - boxW) / 2);
  // Always clear of the crawl hands band.
  const by = h - HANDS_RESERVE - boxH - 4;

  ctx.fillStyle = pal('0');
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.fillStyle = pal('4');
  ctx.fillRect(bx, by, boxW, 1);
  ctx.fillRect(bx, by + boxH - 1, boxW, 1);
  ctx.fillRect(bx, by, 1, boxH);
  ctx.fillRect(bx + boxW - 1, by, 1, boxH);
  ctx.fillStyle = pal('2');
  ctx.fillRect(bx + 1, by + 1, boxW - 2, 1);
  ctx.fillRect(bx + 1, by + boxH - 2, boxW - 2, 1);

  let ty = by + 7;
  for (const line of lines) {
    const lx = bx + Math.floor((boxW - line.length * 6) / 2);
    drawText(ctx, line, lx, ty, '7', 1, '1');
    ty += 10;
  }
}

export function drawHud(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  health: number,
  goal: string,
  msg: string | null,
  msgT: number,
  levelName: string,
  name: string,
): void {
  const barW = 80;
  ctx.fillStyle = pal('1');
  ctx.fillRect(8, 8, barW + 4, 10);
  ctx.fillStyle = health > 0.35 ? pal('G') : pal('R');
  ctx.fillRect(10, 10, Math.floor(barW * Math.max(0, health)), 6);
  drawText(ctx, name, 8, 22, '5', 1);
  drawText(ctx, levelName, 8, 34, 'c', 1);

  const goalX = Math.max(8, w - 8 - goal.length * 6);
  drawText(ctx, goal, goalX, 8, 'Y', 1);
  if (msg && msgT > 0) {
    drawTextBox(ctx, w, h, msg);
  }
  drawText(ctx, 'WASD MOVE  E USE  ESC PAUSE', 8, h - 12, '3', 1);
}