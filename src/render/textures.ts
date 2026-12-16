import { pal } from './palette';

export const TEX_W = 16;

/** Brushed duct panel with horizontal seam + corner rivets. */
const METAL: string[] = [
  '3333333333333333',
  '3222222222222223',
  '32yy22222222yy23',
  '32yY22222222Yy23',
  '32yy22222222yy23',
  '3222222222222223',
  '3222222222222223',
  '3333333333333333',
  '3222333333222223',
  '3222222222222223',
  '3222222222222223',
  '3222222222222223',
  '32yy22222222yy23',
  '32yY22222222Yy23',
  '32yy22222222yy23',
  '3333333333333333',
];

/** Horizontal vent louvers. */
const GRATE: string[] = [
  '1111111111111111',
  '1000000000000001',
  '1000000000000001',
  '1111111111111111',
  '1000000000000001',
  '1000000000000001',
  '1111111111111111',
  '1000000000000001',
  '1000000000000001',
  '1111111111111111',
  '1000000000000001',
  '1000000000000001',
  '1111111111111111',
  '1000000000000001',
  '1000000000000001',
  '1111111111111111',
];

/** Vertical duct joint flange. */
const RIVET: string[] = [
  '4444444444444444',
  '4333333333333334',
  '43yy33333333yy34',
  '43yY33333333Yy34',
  '43yy33333333yy34',
  '4333333333333334',
  '4444444444444444',
  '4333333333333334',
  '4333333333333334',
  '4444444444444444',
  '4333333333333334',
  '43yy33333333yy34',
  '43yY33333333Yy34',
  '43yy33333333yy34',
  '4333333333333334',
  '4444444444444444',
];

/** Circular fan housing. */
const FAN: string[] = [
  '1111111111111111',
  '1122223333222211',
  '122yyyy333yyyy21',
  '12yYYy3333yYYy21',
  '12yyyy3yy3yyyy21',
  '123333yyyy333321',
  '12333yyyyyy33321',
  '1333yyyYYyyy3331',
  '1333yyyYYyyy3331',
  '12333yyyyyy33321',
  '123333yyyy333321',
  '12yyyy3yy3yyyy21',
  '12yYYy3333yYYy21',
  '122yyyy333yyyy21',
  '1122223333222211',
  '1111111111111111',
];

/** Amber service light. */
const LIGHT: string[] = [
  '2222222222222222',
  '2333333333333332',
  '2333333333333332',
  '233yyyyyyyyyy332',
  '233yYYYYYYYYy332',
  '233yYwwwwwwYy332',
  '233yYYYYYYYYy332',
  '233yyyyyyyyyy332',
  '2333333333333332',
  '2333333333333332',
  '2222222222222222',
  '2333333333333332',
  '2333333333333332',
  '2333333333333332',
  '2333333333333332',
  '2222222222222222',
];

const CEIL: string[] = [
  '1111111111111111',
  '1222222222222221',
  '1233333333333321',
  '1233yy3333yy3321',
  '1233yY3333Yy3321',
  '1233yy3333yy3321',
  '1233333333333321',
  '1222222222222221',
  '1111111111111111',
  '1222222222222221',
  '1233333333333321',
  '1233333333333321',
  '1233333333333321',
  '1222222222222221',
  '1111111111111111',
  '1111111111111111',
];

const FLOOR: string[] = [
  '3333333333333333',
  '3222222222222223',
  '3222222222222223',
  '3333333333333333',
  '3222222222222223',
  '3222yy2222yy2223',
  '3222yY2222Yy2223',
  '3222yy2222yy2223',
  '3222222222222223',
  '3333333333333333',
  '3222222222222223',
  '3222222222222223',
  '3333333333333333',
  '3222222222222223',
  '3222222222222223',
  '3333333333333333',
];

export type WallTex = typeof METAL;

export interface TexSet {
  wall: WallTex;
  grate: WallTex;
  rivet: WallTex;
  fan: WallTex;
  light: WallTex;
  floor: WallTex;
  ceil: WallTex;
}

export const TEX: TexSet = {
  wall: METAL,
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
  const base = pal(ch);
  if (shade >= 0.95) return base;
  const f = 0.35 + shade * 0.65;
  const r = parseInt(base.slice(1, 3), 16);
  const g = parseInt(base.slice(3, 5), 16);
  const b = parseInt(base.slice(5, 7), 16);
  const mix = (v: number) => Math.floor(v * f);
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}