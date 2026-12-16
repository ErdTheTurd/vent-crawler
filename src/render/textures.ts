import { palSolid } from './palette';

export const TEX_W = 16;

/** Worn sheet metal: seam, scratched rivets, rust bloom, dust. */
const METAL_A: string[] = [
  '2222222222222222',
  '2111111111111112',
  '21rr11111111rr12',
  '21r3111111113r12',
  '21rr11111111rr12',
  '2111111111111112',
  '2111133333111112',
  '2222222222222222',
  '2111111111111112',
  '2111111111111112',
  '2111141111411112',
  '2111111111111112',
  '21rr11111111rr12',
  '21r3111111113r12',
  '21rr11111111rr12',
  '2222222222222222',
];

/** Alternate panel: dent, more grime on lower edge. */
const METAL_B: string[] = [
  '2222222222222222',
  '2111111211111112',
  '2111112211111112',
  '2111122211111112',
  '2111112211111112',
  '2111111211111112',
  '2rrrrrrrrrrrrr12',
  '2222222222222222',
  '2111111111111112',
  '2114111111114112',
  '2111111111111112',
  '2111111111111112',
  '2111rr1111rr1112',
  '2111r31113r31112',
  '2111rr1111rr1112',
  '2222222222222222',
];

/** Louver grate with cobweb in a corner. */
const GRATE: string[] = [
  '1111111111111111',
  '1000100010001001',
  '1000100010001441',
  '1111111111111411',
  '1000100010001001',
  '1000100010001001',
  '1111111111111111',
  '1000100010001001',
  '1000100010001001',
  '1111111111111111',
  '1000100010001001',
  '1444100010001001',
  '1141111111111111',
  '1000100010001001',
  '1000100010001001',
  '1111111111111111',
];

/** Flange joint, bolts worn uneven. */
const RIVET: string[] = [
  '3333333333333333',
  '3222222222222223',
  '32yy22222222y223',
  '32y3222222223223',
  '32yy22222222rr23',
  '3222222222222r23',
  '3333333333333333',
  '3222222222222223',
  '3222222222222223',
  '3333333333333333',
  '3222222222222223',
  '32rr22222222yy23',
  '32r3222222223y23',
  '32rr22222222yy23',
  '3222222222222223',
  '3333333333333333',
];

/** Fan housing, blade hint + grease. */
const FAN: string[] = [
  '1111111111111111',
  '1122222222222211',
  '122yyyy2222yyy21',
  '12y3yy2222yy3y21',
  '12yyyy2yy2yyyy21',
  '122222yyyy222221',
  '12222yyyyyy22221',
  '1222yyy33yyy2221',
  '1222yyy33yyy2221',
  '12222yyyyyy22221',
  '122222yyyy222221',
  '12yyyy2yy2yyyy21',
  '12y3yy2222yy3y21',
  '122yyyy2222yyy21',
  '112222rrrr222211',
  '1111111111111111',
];

/** Service lamp strip, cracked glass. */
const LIGHT: string[] = [
  '2222222222222222',
  '2111111111111112',
  '211yyyyyyyyyy112',
  '211y555y555y5112',
  '211y5555555y5112',
  '211yyyyyyyyyy112',
  '2111111111111112',
  '2222222222222222',
  '2111111111111112',
  '2111111111111112',
  '2111rr1111rr1112',
  '2111111111111112',
  '2111111111111112',
  '2111111111111112',
  '2111111111111112',
  '2222222222222222',
];

const CEIL: string[] = [
  '1111111111111111',
  '1222222222222221',
  '1233333333333321',
  '1233yy3333yy3321',
  '1233y333333y3321',
  '1233yy3333rr3321',
  '1233333333333321',
  '1222222222222221',
  '1111111111111111',
  '1222222222222221',
  '1233333333333321',
  '1233333443333321',
  '1233333333333321',
  '1222222222222221',
  '1111111111111111',
  '1111111111111111',
];

const FLOOR: string[] = [
  '2222222222222222',
  '2111111111111112',
  '2111111111111112',
  '2222222222222222',
  '2111111111411112',
  '2111rr1111r31112',
  '2111r31111rr1112',
  '2111111111111112',
  '2111111111111112',
  '2222222222222222',
  '2111111111111112',
  '2111114111111112',
  '2222222222222222',
  '2111111111111112',
  '2111111111111112',
  '2222222222222222',
];

export type WallTex = string[];

export interface TexSet {
  wall: WallTex;
  wallAlt: WallTex;
  grate: WallTex;
  rivet: WallTex;
  fan: WallTex;
  light: WallTex;
  floor: WallTex;
  ceil: WallTex;
}

export const TEX: TexSet = {
  wall: METAL_A,
  wallAlt: METAL_B,
  grate: GRATE,
  rivet: RIVET,
  fan: FAN,
  light: LIGHT,
  floor: FLOOR,
  ceil: CEIL,
};

export function sampleTex(tex: string[], u: number, v: number): string {
  const x = ((Math.floor(u * TEX_W) % TEX_W) + TEX_W) % TEX_W;
  const y = ((Math.floor(v * TEX_W) % TEX_W) + TEX_W) % TEX_W;
  return tex[y]![x] ?? '1';
}

export function texColor(ch: string, shade: number): string {
  const base = palSolid(ch);
  if (shade >= 0.92) return base;
  const f = 0.4 + shade * 0.6;
  const r = parseInt(base.slice(1, 3), 16);
  const g = parseInt(base.slice(3, 5), 16);
  const b = parseInt(base.slice(5, 7), 16);
  const mix = (v: number) => Math.floor(v * f);
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}