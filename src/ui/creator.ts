import { composePortrait } from '../character/parts';
import { saveCharacter } from '../character/storage';
import type { Accessory, CharacterData, HairColor, HairStyle, OutfitPants, OutfitTop, SkinTone } from '../character/types';
import { DEFAULT_CHARACTER } from '../character/types';
import { drawBitmap } from '../render/bitmap';
import { drawText, drawTextCentered } from '../render/font';
import { pal } from '../render/palette';

const FIELDS = ['name', 'skin', 'hairStyle', 'hairColor', 'top', 'pants', 'accessory'] as const;
type Field = (typeof FIELDS)[number];

const SKIN_L = ['PALE', 'WARM', 'TAN', 'DEEP'];
const HAIR_S_L = ['BUZZ', 'PART', 'MOHAWK'];
const HAIR_C_L = ['INK', 'BROWN', 'COPPER', 'BLOND'];
const TOP_L = ['CYAN COVER', 'GREEN VEST', 'ORANGE SUIT'];
const PANT_L = ['GREY WORK', 'OVERALLS', 'OLIVE CARGO'];
const ACC_L: Accessory[] = ['none', 'headlamp', 'goggles', 'hardhat'];
const ACC_LABEL = ['NONE', 'HEADLAMP', 'GOGGLES', 'HARD HAT'];

export class CharacterCreator {
  fieldIdx = 0;
  data: CharacterData;
  done = false;
  nameEdit = false;
  nameBuf = '';

  constructor(seed?: CharacterData | null) {
    this.data = { ...(seed ?? DEFAULT_CHARACTER) };
    this.nameBuf = this.data.name;
  }

  get field(): Field {
    return FIELDS[this.fieldIdx]!;
  }

  handle(input: {
    menuUp: boolean;
    menuDown: boolean;
    menuLeft: boolean;
    menuRight: boolean;
    confirm: boolean;
    back: boolean;
  }): void {
    if (this.nameEdit) {
      if (input.back) this.nameEdit = false;
      if (input.confirm) {
        this.data.name = this.nameBuf.slice(0, 8).toUpperCase() || 'TECH';
        this.nameEdit = false;
      }
      return;
    }
    if (input.menuUp) this.fieldIdx = (this.fieldIdx + FIELDS.length - 1) % FIELDS.length;
    if (input.menuDown) this.fieldIdx = (this.fieldIdx + 1) % FIELDS.length;

    const f = this.field;
    const dir = input.menuLeft ? -1 : input.menuRight ? 1 : 0;
    if (dir === 0) {
      if (f === 'name' && input.confirm) {
        this.nameEdit = true;
        this.nameBuf = this.data.name;
      } else if (f === 'accessory' && input.confirm) {
        saveCharacter(this.data);
        this.done = true;
      }
      return;
    }
    if (f === 'skin') this.data.skin = wrapIdx(this.data.skin, dir, 4) as SkinTone;
    if (f === 'hairStyle') this.data.hairStyle = wrapIdx(this.data.hairStyle, dir, 3) as HairStyle;
    if (f === 'hairColor') this.data.hairColor = wrapIdx(this.data.hairColor, dir, 4) as HairColor;
    if (f === 'top') this.data.top = wrapIdx(this.data.top, dir, 3) as OutfitTop;
    if (f === 'pants') this.data.pants = wrapIdx(this.data.pants, dir, 3) as OutfitPants;
    if (f === 'accessory') {
      const i = ACC_L.indexOf(this.data.accessory);
      const ni = (i + dir + ACC_L.length) % ACC_L.length;
      this.data.accessory = ACC_L[ni]!;
    }
  }

  typeKey(ch: string): void {
    if (!this.nameEdit) return;
    if (ch === 'Backspace') this.nameBuf = this.nameBuf.slice(0, -1);
    else if (ch.length === 1 && /[a-zA-Z0-9 ]/.test(ch) && this.nameBuf.length < 8) this.nameBuf += ch;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = pal('0');
    ctx.fillRect(0, 0, w, h);
  drawTextCentered(ctx, 'TECH PROFILE', w / 2, 12, 'Y', 2, '1');
    const portrait = composePortrait(this.data);
    drawBitmap(ctx, portrait, 14, 28, 4);

    const lines: [string, string][] = [
      ['NAME', this.nameEdit ? `${this.nameBuf}_` : this.data.name],
      ['SKIN', SKIN_L[this.data.skin]!],
      ['HAIR', HAIR_S_L[this.data.hairStyle]!],
      ['COLOR', HAIR_C_L[this.data.hairColor]!],
      ['TOP', TOP_L[this.data.top]!],
      ['PANTS', PANT_L[this.data.pants]!],
      ['GEAR', ACC_LABEL[ACC_L.indexOf(this.data.accessory)]!],
    ];
    const x0 = 118;
    let y = 48;
    for (let i = 0; i < lines.length; i++) {
      const [lab, val] = lines[i]!;
      const active = FIELDS[i] === this.field;
      drawText(ctx, lab, x0, y, active ? 'Y' : '4', 1, active ? '1' : null);
      drawText(ctx, val, x0 + 72, y, active ? '7' : '5', 1);
      y += 14;
    }
    drawTextCentered(ctx, 'ENTER: SAVE AND CRAWL', w / 2, h - 28, '6', 1);
    drawTextCentered(ctx, 'ARROWS: PICK   LEFT/RIGHT: CHANGE', w / 2, h - 14, '3', 1);
    if (this.nameEdit) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, w, h);
      drawTextCentered(ctx, 'TYPE NAME', w / 2, h / 2 - 20, 'Y', 2);
      drawTextCentered(ctx, this.nameBuf || '_', w / 2, h / 2, '7', 2);
    }
  }
}

function wrapIdx(v: number, d: number, n: number): number {
  return (v + d + n) % n;
}