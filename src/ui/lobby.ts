import { composePortrait } from '../character/parts';
import { drawBitmap } from '../render/bitmap';
import { drawText, drawTextCentered } from '../render/font';
import { palSolid } from '../render/palette';
import type { RoomSession } from '../net/room';

export type TitleChoice = 'solo' | 'create' | 'join';

export class TitleMenu {
  idx = 0;
  readonly choices: { id: TitleChoice; label: string }[] = [
    { id: 'solo', label: 'SOLO CRAWL' },
    { id: 'create', label: 'CREATE ROOM' },
    { id: 'join', label: 'JOIN ROOM' },
  ];

  get selected(): TitleChoice {
    return this.choices[this.idx]!.id;
  }

  handle(input: { menuUp: boolean; menuDown: boolean; confirm: boolean }): TitleChoice | null {
    if (input.menuUp) this.idx = (this.idx + this.choices.length - 1) % this.choices.length;
    if (input.menuDown) this.idx = (this.idx + 1) % this.choices.length;
    if (input.confirm) return this.selected;
    return null;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    let y = h - 72;
    for (let i = 0; i < this.choices.length; i++) {
      const c = this.choices[i]!;
      const on = i === this.idx;
      if (on) {
        ctx.fillStyle = palSolid('y');
        ctx.fillRect(w / 2 - 64, y - 2, 128, 11);
      }
      drawTextCentered(ctx, c.label, w / 2, y, on ? '1' : '3', 1, null);
      y += 13;
    }
  }
}

export class JoinPrompt {
  code = '';
  done = false;
  cancelled = false;

  typeKey(ch: string): void {
    if (ch === 'Backspace') this.code = this.code.slice(0, -1);
    else if (ch === 'Escape') this.cancelled = true;
    else if (/^[a-zA-Z0-9]$/.test(ch) && this.code.length < 6) this.code += ch.toUpperCase();
    else if (ch === 'Enter' && this.code.length >= 3) this.done = true;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = 'rgba(14,12,10,0.75)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = palSolid('3');
    ctx.fillRect(40, h / 2 - 36, w - 80, 64);
    ctx.fillStyle = palSolid('4');
    ctx.fillRect(44, h / 2 - 32, w - 88, 56);
    drawTextCentered(ctx, 'ROOM CODE', w / 2, h / 2 - 24, '1', 1, null);
    drawTextCentered(ctx, this.code || '_', w / 2, h / 2 - 6, '1', 2, null);
    drawTextCentered(ctx, 'ENTER JOIN  ESC BACK', w / 2, h / 2 + 14, '2', 1, null);
  }
}

export class LobbyScreen {
  constructor(private session: RoomSession) {}

  draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = palSolid('1');
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = palSolid('3');
    ctx.fillRect(16, 12, w - 32, h - 24);
    ctx.fillStyle = palSolid('4');
    ctx.fillRect(20, 16, w - 40, h - 32);

    drawTextCentered(ctx, 'VENT LOBBY', w / 2, 24, '1', 2, null);
    drawTextCentered(ctx, `CODE ${this.session.roomCode}`, w / 2, 44, 'y', 2, null);
    drawTextCentered(ctx, this.session.isHost ? 'YOU ARE HOST' : 'WAITING ON HOST', w / 2, 62, '2', 1, null);

    // Host first, then others by id
    const list = [...this.session.presenceList].sort((a, b) => {
      if (a.host !== b.host) return a.host ? -1 : 1;
      return a.id.localeCompare(b.id);
    });
    let y = 78;
    for (let i = 0; i < 4; i++) {
      const slotX = 28 + i * 54;
      ctx.fillStyle = palSolid('2');
      ctx.fillRect(slotX, y, 48, 72);
      const m = list[i];
      if (m) {
        drawBitmap(ctx, composePortrait(m.character), slotX + 8, y + 4, 2);
        drawText(ctx, m.name.slice(0, 6), slotX + 4, y + 58, '5', 1, null);
        if (m.host) drawText(ctx, 'H', slotX + 36, y + 2, 'y', 1, null);
        if (m.id === this.session.localId) drawText(ctx, 'YOU', slotX + 14, y + 48, 'y', 1, null);
      } else {
        drawText(ctx, '-', slotX + 18, y + 30, '3', 1, null);
      }
    }

    if (this.session.error) {
      drawTextCentered(ctx, this.session.error, w / 2, h - 40, 'r', 1, null);
    } else if (this.session.isHost) {
      drawTextCentered(ctx, 'ENTER START CRAWL', w / 2, h - 40, '1', 1, null);
    } else {
      drawTextCentered(ctx, 'HOLD TIGHT', w / 2, h - 40, '2', 1, null);
    }
    drawTextCentered(ctx, 'ESC LEAVE', w / 2, h - 26, '2', 1, null);
  }
}