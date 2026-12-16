import { composeHands } from '../character/parts';
import type { CharacterData } from '../character/types';
import { drawBitmap } from './bitmap';
import { drawText, wrapLines } from './font';
import { palSolid } from './palette';

/** Hands sit low; story slip sits above them. */
export const HANDS_RESERVE = 38;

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
  const hw = (hands[0]?.length ?? 80) * scale;
  const hh = hands.length * scale;
  drawBitmap(ctx, hands, Math.floor(w / 2 - hw / 2), Math.floor(h - hh - 2 + bob), scale);
}

/** Duct-tape work slip: scuffed paper note stuck to the vent. */
export function drawTextBox(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
): void {
  const maxChars = Math.floor((w - 40) / 6);
  const lines = wrapLines(text, Math.max(12, maxChars));
  const innerW = Math.max(...lines.map((l) => l.length * 6)) + 14;
  const boxW = Math.min(w - 20, innerW);
  const boxH = lines.length * 10 + 14;
  const bx = Math.floor((w - boxW) / 2);
  const by = h - HANDS_RESERVE - boxH - 6;

  // Paper
  ctx.fillStyle = palSolid('4');
  ctx.fillRect(bx, by, boxW, boxH);
  // Dirt corner
  ctx.fillStyle = palSolid('3');
  ctx.fillRect(bx + boxW - 6, by, 6, 4);
  ctx.fillRect(bx, by + boxH - 3, 8, 3);
  // Duct tape strips (top + bottom)
  ctx.fillStyle = palSolid('2');
  ctx.fillRect(bx - 2, by - 3, boxW + 4, 4);
  ctx.fillRect(bx + 4, by + boxH - 1, boxW - 8, 3);
  // Tape shine dither
  ctx.fillStyle = palSolid('3');
  for (let x = bx; x < bx + boxW; x += 3) ctx.fillRect(x, by - 2, 1, 1);
  // Border scratches
  ctx.fillStyle = palSolid('1');
  ctx.fillRect(bx, by, boxW, 1);
  ctx.fillRect(bx, by + boxH - 1, boxW, 1);

  let ty = by + 6;
  for (const line of lines) {
    const lx = bx + Math.floor((boxW - line.length * 6) / 2);
    drawText(ctx, line, lx, ty, '1', 1, null);
    ty += 10;
  }
}

/** Stenciled metal plate HUD, not a glass overlay. */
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
  // Left plate: name + vitals
  ctx.fillStyle = palSolid('2');
  ctx.fillRect(4, 4, 92, 36);
  ctx.fillStyle = palSolid('1');
  ctx.fillRect(4, 4, 92, 1);
  ctx.fillRect(4, 39, 92, 1);
  ctx.fillStyle = palSolid('r');
  ctx.fillRect(6, 6, Math.floor(84 * Math.max(0, Math.min(1, health))), 5);
  ctx.fillStyle = palSolid('1');
  ctx.fillRect(6, 6, 84, 1);
  drawText(ctx, name.slice(0, 8), 6, 16, '5', 1, null);
  drawText(ctx, levelName, 6, 28, 'y', 1, null);

  // Right plate: goal stencil
  const gw = Math.min(goal.length * 6 + 10, w - 110);
  const gx = w - gw - 4;
  ctx.fillStyle = palSolid('2');
  ctx.fillRect(gx, 4, gw, 14);
  ctx.fillStyle = palSolid('1');
  ctx.fillRect(gx, 4, gw, 1);
  drawText(ctx, goal, gx + 5, 7, 'y', 1, null);

  if (msg && msgT > 0) drawTextBox(ctx, w, h, msg);

  // Bottom curb label
  ctx.fillStyle = palSolid('1');
  ctx.fillRect(0, h - 11, w, 11);
  drawText(ctx, 'WASD  E USE  ESC', 6, h - 9, '3', 1, null);
}