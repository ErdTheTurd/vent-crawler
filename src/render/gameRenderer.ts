import type { CharacterData } from '../character/types';
import type { GameState } from '../game/types';
import { storyLines } from '../game/sim';
import { drawBitmap } from './bitmap';
import { drawText, drawTextCentered, wrapLines } from './font';
import { drawHands, drawHud } from './hud';
import { drawLogoWord } from './logo';
import { pal } from './palette';
import { renderView } from './raycast';
import { composePortrait } from '../character/parts';

export class GameRenderer {
  private off: HTMLCanvasElement;
  private offCtx: CanvasRenderingContext2D;
  readonly viewW: number;
  readonly viewH: number;

  constructor(private canvas: HTMLCanvasElement, viewW: number, viewH: number) {
    this.viewW = viewW;
    this.viewH = viewH;
    this.off = document.createElement('canvas');
    this.off.width = viewW;
    this.off.height = viewH;
    this.offCtx = this.off.getContext('2d')!;
    this.offCtx.imageSmoothingEnabled = false;
  }

  get bufferCtx(): CanvasRenderingContext2D {
    return this.offCtx;
  }

  drawCreator(creator: import('../ui/creator').CharacterCreator): void {
    creator.draw(this.offCtx, this.viewW, this.viewH);
    this.blitToScreen();
  }

  draw(state: GameState, ui: { locked: boolean }): void {
    const ctx = this.offCtx;
    const w = this.viewW;
    const h = this.viewH;

    switch (state.mode) {
      case 'title':
        this.drawTitle(ctx, w, h);
        break;
      case 'story':
        this.drawStory(ctx, w, h, state.character);
        break;
      case 'level_intro':
        this.drawIntro(ctx, w, h, state);
        break;
      case 'play':
      case 'paused':
        renderView(ctx, w, h, state.map, state.player, state.enemies, state.flash);
        // Hands first; HUD/text box always paints on top so copy is never covered.
        drawHands(ctx, w, h, state.character, state.player.crawlPhase);
        drawHud(
          ctx,
          w,
          h,
          state.player.health,
          state.map.goalText,
          state.message,
          state.messageT,
          state.map.name,
          state.character.name,
        );
        if (state.mode === 'paused') this.drawPause(ctx, w, h);
        if (!ui.locked) {
          drawTextCentered(ctx, 'CLICK TO LOOK AROUND', w / 2, h / 2, 'Y', 1, '1');
        }
        break;
      case 'win_level':
      case 'win_game':
        this.drawEnd(ctx, w, h, state, state.mode === 'win_game');
        break;
      case 'dead':
        this.drawDead(ctx, w, h, state);
        break;
      default:
        ctx.fillStyle = pal('0');
        ctx.fillRect(0, 0, w, h);
    }

    this.blitToScreen();
  }

  blitToScreen(): void {
    const ctx = this.canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const scale = Math.min(this.canvas.width / this.viewW, this.canvas.height / this.viewH);
    const dw = this.viewW * scale;
    const dh = this.viewH * scale;
    const dx = (this.canvas.width - dw) / 2;
    const dy = (this.canvas.height - dh) / 2;
    ctx.drawImage(this.off, 0, 0, this.viewW, this.viewH, dx, dy, dw, dh);
  }

  private drawTitle(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = pal('0');
    ctx.fillRect(0, 0, w, h);
    // Decorative vent grille strip
    for (let x = 0; x < w; x += 8) {
      for (let y = 0; y < 20; y += 8) {
        ctx.fillStyle = pal((x / 8 + y / 8) % 2 === 0 ? '2' : '1');
        ctx.fillRect(x, y, 6, 6);
        if ((x + y) % 24 === 0) {
          ctx.fillStyle = pal('y');
          ctx.fillRect(x + 2, y + 2, 2, 2);
        }
      }
    }
    drawLogoWord(ctx, 'VENT', w / 2, 40, 'Y', 'o', 3);
    drawLogoWord(ctx, 'CRAWLER', w / 2, 84, 'c', '1', 2);
    drawTextCentered(ctx, 'PRESS ENTER TO START', w / 2, h - 40, '7', 1);
    drawTextCentered(ctx, 'HELIO TOWER MAINTENANCE DIV.', w / 2, h - 22, '4', 1);
  }

  private drawStory(ctx: CanvasRenderingContext2D, w: number, h: number, ch: CharacterData): void {
    ctx.fillStyle = pal('0');
    ctx.fillRect(0, 0, w, h);
    const portrait = composePortrait(ch);
    drawBitmap(ctx, portrait, 24, 40, 4);
    drawText(ctx, ch.name, 24, 24, 'Y', 2);
    let y = 40;
    for (const line of storyLines()) {
      if (line === '') y += 6;
      else {
        drawText(ctx, line, 110, y, '7', 1);
        y += 10;
      }
    }
    drawTextCentered(ctx, 'ENTER: DROP INTO THE VENT', w / 2, h - 20, '6', 1);
  }

  private drawIntro(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState): void {
    ctx.fillStyle = pal('1');
    ctx.fillRect(0, 0, w, h);
    drawTextCentered(ctx, state.map.name, w / 2, 50, 'Y', 2, '0');
    for (const [i, line] of wrapLines(state.map.storyBeat, 34).entries()) {
      drawTextCentered(ctx, line, w / 2, 90 + i * 12, '7', 1);
    }
    drawTextCentered(ctx, `OBJECTIVE: ${state.map.goalText}`, w / 2, 130, 'c', 1);
    drawTextCentered(ctx, 'ENTER TO CRAWL', w / 2, h - 30, '6', 1);
  }

  private drawEnd(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState, final: boolean): void {
    ctx.fillStyle = pal('0');
    ctx.fillRect(0, 0, w, h);
    drawTextCentered(ctx, final ? 'BREEZE OFFLINE' : 'LEVEL CLEAR', w / 2, 60, 'G', 2, '1');
    drawTextCentered(ctx, state.message ?? '', w / 2, 100, '7', 1);
    if (final) {
      drawTextCentered(ctx, 'MIRA: "NEXT TIME WE TAKE THE STAIRS."', w / 2, 130, '5', 1);
    }
    drawTextCentered(ctx, 'ENTER', w / 2, h - 30, 'Y', 1);
  }

  private drawDead(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState): void {
    ctx.fillStyle = pal('0');
    ctx.fillRect(0, 0, w, h);
    drawTextCentered(ctx, 'VENT CLAIMED YOU', w / 2, 80, 'R', 2, '1');
    drawTextCentered(ctx, state.deathCause, w / 2, 120, '5', 1);
    drawTextCentered(ctx, 'ENTER TO RETRY', w / 2, h - 30, '7', 1);
  }

  private drawPause(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, w, h);
    drawTextCentered(ctx, 'PAUSED', w / 2, h / 2 - 8, 'Y', 2);
    drawTextCentered(ctx, 'ESC RESUME', w / 2, h / 2 + 20, '7', 1);
  }
}