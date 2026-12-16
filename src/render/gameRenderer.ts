import type { CharacterData } from '../character/types';
import type { GameState } from '../game/types';
import { storyLines } from '../game/sim';
import { composePortrait } from '../character/parts';
import { drawBitmap } from './bitmap';
import { drawText, drawTextCentered, wrapLines } from './font';
import { drawHands, drawHud } from './hud';
import { drawLogoWord } from './logo';
import { palSolid } from './palette';
import { ParticleBag } from './particles';
import { renderView } from './raycast';

export class GameRenderer {
  private off: HTMLCanvasElement;
  private offCtx: CanvasRenderingContext2D;
  readonly viewW: number;
  readonly viewH: number;
  readonly particles = new ParticleBag();

  constructor(private canvas: HTMLCanvasElement, viewW: number, viewH: number) {
    this.viewW = viewW;
    this.viewH = viewH;
    this.off = document.createElement('canvas');
    this.off.width = viewW;
    this.off.height = viewH;
    this.offCtx = this.off.getContext('2d')!;
    this.offCtx.imageSmoothingEnabled = false;
  }

  drawCreator(creator: import('../ui/creator').CharacterCreator): void {
    this.paintClipboardBg();
    creator.draw(this.offCtx, this.viewW, this.viewH);
    this.blitToScreen(0);
  }

  draw(state: GameState, ui: { locked: boolean }): void {
    const ctx = this.offCtx;
    const w = this.viewW;
    const h = this.viewH;
    const bob = state.mode === 'play' ? state.player.bob * h * 8 : 0;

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
        // Head-bob: shift hands slightly with crawl
        drawHands(ctx, w, h, state.character, state.player.crawlPhase + bob);
        this.particles.draw(ctx, palSolid);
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
        if (state.flash > 0) {
          ctx.fillStyle = `rgba(139,58,40,${Math.min(0.45, state.flash * 2)})`;
          ctx.fillRect(0, 0, w, h);
        }
        if (state.mode === 'paused') this.drawPause(ctx, w, h);
        if (!ui.locked) {
          drawTextCentered(ctx, 'CLICK TO LOOK', w / 2, h / 2, 'y', 1, '1');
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
        ctx.fillStyle = palSolid('0');
        ctx.fillRect(0, 0, w, h);
    }

    this.blitToScreen(state.shake);
  }

  blitToScreen(shake: number): void {
    const ctx = this.canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0e0c0a';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const scale = Math.min(this.canvas.width / this.viewW, this.canvas.height / this.viewH);
    const dw = this.viewW * scale;
    const dh = this.viewH * scale;
    let dx = (this.canvas.width - dw) / 2;
    let dy = (this.canvas.height - dh) / 2;
    if (shake > 0) {
      dx += (Math.random() - 0.5) * shake * 14 * scale;
      dy += (Math.random() - 0.5) * shake * 10 * scale;
    }
    ctx.drawImage(this.off, 0, 0, this.viewW, this.viewH, dx, dy, dw, dh);
  }

  private paintClipboardBg(): void {
    const ctx = this.offCtx;
    const w = this.viewW;
    const h = this.viewH;
    ctx.fillStyle = palSolid('1');
    ctx.fillRect(0, 0, w, h);
    // Clipboard board
    ctx.fillStyle = palSolid('3');
    ctx.fillRect(10, 8, w - 20, h - 16);
    ctx.fillStyle = palSolid('4');
    ctx.fillRect(14, 14, w - 28, h - 28);
    // Clip
    ctx.fillStyle = palSolid('2');
    ctx.fillRect(w / 2 - 18, 4, 36, 12);
    ctx.fillStyle = palSolid('1');
    ctx.fillRect(w / 2 - 4, 6, 8, 8);
    // Coffee stain
    ctx.fillStyle = palSolid('r');
    ctx.globalAlpha = 0.25;
    ctx.fillRect(w - 48, h - 40, 14, 10);
    ctx.globalAlpha = 1;
  }

  private drawTitle(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = palSolid('0');
    ctx.fillRect(0, 0, w, h);
    // Dented panel strip
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = palSolid((x / 8) % 3 === 0 ? '2' : '1');
      ctx.fillRect(x, 0, 7, 18);
      if (x % 24 === 0) {
        ctx.fillStyle = palSolid('y');
        ctx.fillRect(x + 2, 6, 2, 2);
      }
      if (x % 40 === 8) {
        ctx.fillStyle = palSolid('r');
        ctx.fillRect(x + 1, 14, 3, 2);
      }
    }
    // Stencil spray title on metal
    ctx.fillStyle = palSolid('2');
    ctx.fillRect(20, 36, w - 40, 70);
    ctx.fillStyle = palSolid('1');
    ctx.fillRect(22, 38, w - 44, 66);
    drawLogoWord(ctx, 'VENT', w / 2, 44, 'y', 'r', 3);
    drawLogoWord(ctx, 'CRAWLER', w / 2, 80, '4', '1', 2);
    // Duct-tape start label
    ctx.fillStyle = palSolid('3');
    ctx.fillRect(w / 2 - 70, h - 48, 140, 16);
    ctx.fillStyle = palSolid('2');
    ctx.fillRect(w / 2 - 72, h - 50, 144, 4);
    drawTextCentered(ctx, 'PRESS ENTER', w / 2, h - 44, '1', 1, null);
    drawTextCentered(ctx, 'HELIO TOWER MAINT.', w / 2, h - 22, '3', 1, null);
  }

  private drawStory(ctx: CanvasRenderingContext2D, w: number, h: number, ch: CharacterData): void {
    this.paintClipboardBg();
    const portrait = composePortrait(ch);
    drawBitmap(ctx, portrait, 20, 36, 3);
    drawText(ctx, ch.name, 20, 22, '1', 2, null);
    let y = 36;
    for (const line of storyLines()) {
      if (line === '') y += 5;
      else {
        drawText(ctx, line, 90, y, '1', 1, null);
        y += 9;
      }
    }
    ctx.fillStyle = palSolid('2');
    ctx.fillRect(w / 2 - 80, h - 28, 160, 14);
    drawTextCentered(ctx, 'ENTER: CRAWL IN', w / 2, h - 25, '5', 1, null);
  }

  private drawIntro(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState): void {
    ctx.fillStyle = palSolid('1');
    ctx.fillRect(0, 0, w, h);
    // Stenciled door placard
    ctx.fillStyle = palSolid('2');
    ctx.fillRect(30, 40, w - 60, 90);
    ctx.fillStyle = palSolid('3');
    ctx.fillRect(34, 44, w - 68, 82);
    drawTextCentered(ctx, state.map.name, w / 2, 54, 'y', 2, '1');
    for (const [i, line] of wrapLines(state.map.storyBeat, 28).entries()) {
      drawTextCentered(ctx, line, w / 2, 84 + i * 10, '1', 1, null);
    }
    drawTextCentered(ctx, state.map.goalText, w / 2, 118, 'r', 1, null);
    drawTextCentered(ctx, 'ENTER', w / 2, h - 28, '5', 1, null);
  }

  private drawEnd(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState, final: boolean): void {
    ctx.fillStyle = palSolid('0');
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = palSolid('2');
    ctx.fillRect(24, 50, w - 48, 70);
    ctx.fillStyle = palSolid('4');
    ctx.fillRect(28, 54, w - 56, 62);
    drawTextCentered(ctx, final ? 'BREEZE OFFLINE' : 'DUCT CLEAR', w / 2, 64, '1', 2, null);
    for (const [i, line] of wrapLines(state.message ?? '', 28).entries()) {
      drawTextCentered(ctx, line, w / 2, 92 + i * 10, '1', 1, null);
    }
    if (final) drawTextCentered(ctx, 'Mira: next time, stairs.', w / 2, 130, '3', 1, null);
    drawTextCentered(ctx, 'ENTER', w / 2, h - 28, 'y', 1, null);
  }

  private drawDead(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState): void {
    ctx.fillStyle = palSolid('0');
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = palSolid('1');
    ctx.fillRect(20, 55, w - 40, 60);
    ctx.fillStyle = palSolid('r');
    ctx.fillRect(20, 55, w - 40, 3);
    drawTextCentered(ctx, 'VENT CLAIMED YOU', w / 2, 72, '5', 2, null);
    for (const [i, line] of wrapLines(state.deathCause, 30).entries()) {
      drawTextCentered(ctx, line, w / 2, 100 + i * 10, '4', 1, null);
    }
    drawTextCentered(ctx, 'ENTER TO RETRY', w / 2, h - 28, '3', 1, null);
  }

  private drawPause(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = 'rgba(14,12,10,0.55)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = palSolid('2');
    ctx.fillRect(w / 2 - 40, h / 2 - 16, 80, 28);
    drawTextCentered(ctx, 'PAUSED', w / 2, h / 2 - 8, '5', 1, null);
    drawTextCentered(ctx, 'ESC', w / 2, h / 2 + 4, '3', 1, null);
  }
}