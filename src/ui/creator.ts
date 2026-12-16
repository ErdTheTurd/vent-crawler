import { composePortrait } from '../character/parts';
import { saveCharacter } from '../character/storage';
import type { Accessory, CharacterData, HairColor, HairStyle, OutfitPants, OutfitTop, SkinTone } from '../character/types';
import { DEFAULT_CHARACTER } from '../character/types';
import { drawBitmap } from '../render/bitmap';
import { drawText, drawTextCentered } from '../render/font';
import { palSolid } from '../render/palette';

const FIELDS = ['name', 'skin', 'hairStyle', 'hairColor', 'top', 'pants', 'accessory'] as const;
type Field = (typeof FIELDS)[number];

const SKIN_L = ['PALE', 'WARM', 'TAN', 'DEEP'];
const HAIR_S_L = ['BUZZ', 'PART', 'MOHAWK'];
const HAIR_C_L = ['INK', 'BROWN', 'RUST', 'DUST'];
const TOP_L = ['COVERALL', 'VEST', 'JUMPSUIT'];
const PANT_L = ['WORK', 'OVERALLS', 'CARGO'];
const ACC_L: Accessory[] = ['none', 'headlamp', 'goggles', 'hardhat'];
const ACC_LABEL = ['NONE', 'LAMP', 'GOGGLES', 'HARDHAT'];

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
      this.data.accessory = ACC_L[(i + dir + ACC_L.length) % ACC_L.length]!;
    }
  }

  typeKey(ch: string): void {
    if (!this.nameEdit) return;
    if (ch === 'Backspace') this.nameBuf = this.nameBuf.slice(0, -1);
    else if (ch.length === 1 && /[a-zA-Z0-9 ]/.test(ch) && this.nameBuf.length < 8) this.nameBuf += ch;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // Board already painted by renderer; stamp a form title
    drawTextCentered(ctx, 'TECH PROFILE', w / 2, 18, '1', 2, null);
    // Pencil underline
    ctx.fillStyle = palSolid('r');
    ctx.fillRect(w / 2 - 50, 34, 100, 1);

    const portrait = composePortrait(this.data);
    // Photo clipped under tape
    ctx.fillStyle = palSolid('2');
    ctx.fillRect(14, 42, 70, 110);
    drawBitmap(ctx, portrait, 16, 44, 3);
    ctx.fillStyle = palSolid('3');
    ctx.fillRect(12, 40, 74, 5);
    ctx.fillRect(12, 148, 74, 5);

    const lines: [string, string][] = [
      ['NAME', this.nameEdit ? `${this.nameBuf}_` : this.data.name],
      ['SKIN', SKIN_L[this.data.skin]!],
      ['HAIR', HAIR_S_L[this.data.hairStyle]!],
      ['COLOR', HAIR_C_L[this.data.hairColor]!],
      ['TOP', TOP_L[this.data.top]!],
      ['PANTS', PANT_L[this.data.pants]!],
      ['GEAR', ACC_LABEL[ACC_L.indexOf(this.data.accessory)]!],
    ];
    let y = 48;
    for (let i = 0; i < lines.length; i++) {
      const [lab, val] = lines[i]!;
      const active = FIELDS[i] === this.field;
      if (active) {
        ctx.fillStyle = palSolid('y');
        ctx.fillRect(100, y - 2, 140, 11);
      }
      drawText(ctx, lab, 104, y, active ? '1' : '2', 1, null);
      drawText(ctx, val, 160, y, '1', 1, null);
      y += 14;
    }
    drawTextCentered(ctx, 'ENTER ON GEAR TO SAVE', w / 2, h - 26, '1', 1, null);
    drawTextCentered(ctx, 'ARROWS CHANGE', w / 2, h - 14, '2', 1, null);
    if (this.nameEdit) {
      ctx.fillStyle = 'rgba(14,12,10,0.7)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = palSolid('4');
      ctx.fillRect(40, h / 2 - 24, w - 80, 40);
      drawTextCentered(ctx, 'TYPE NAME', w / 2, h / 2 - 16, '1', 1, null);
      drawTextCentered(ctx, this.nameBuf || '_', w / 2, h / 2, '1', 2, null);
    }
  }
}

function wrapIdx(v: number, d: number, n: number): number {
  return (v + d + n) % n;
}