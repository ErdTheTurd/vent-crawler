/**
 * Dusty industrial vent palette — 5 cores + 2 accents.
 * Every draw uses these keys only. Flat fills, dither by hand.
 *
 * 0 void      1 dark metal   2 mid metal   3 light metal   4 dust/paper
 * r rust      y lamp/caution
 * Skin and cloth reuse the same keys (no extra hues).
 */
export const PAL: Record<string, string> = {
  '.': '#00000000',
  '0': '#0e0c0a',
  '1': '#241e1a',
  '2': '#3e3630',
  '3': '#6a5e52',
  '4': '#9a8a78',
  '5': '#d4c4a8',
  r: '#8b3a28',
  y: '#c9a227',
  // Aliases kept so older art keys remap into the tight set
  '6': '#d4c4a8',
  '7': '#d4c4a8',
  R: '#8b3a28',
  o: '#8b3a28',
  O: '#c9a227',
  Y: '#c9a227',
  g: '#3e3630',
  G: '#6a5e52',
  b: '#241e1a',
  B: '#3e3630',
  c: '#6a5e52',
  C: '#9a8a78',
  p: '#3e3630',
  P: '#6a5e52',
  s: '#9a8a78',
  S: '#d4c4a8',
  k: '#6a5e52',
  K: '#3e3630',
  h: '#d4c4a8',
  H: '#8b3a28',
  w: '#d4c4a8',
  W: '#d4c4a8',
};

export function pal(key: string): string {
  const v = PAL[key];
  if (!v || key === '.') return 'rgba(0,0,0,0)';
  return v;
}

/** Solid fills that never go transparent. */
export function palSolid(key: string): string {
  if (key === '.' || !PAL[key]) return '#0e0c0a';
  return PAL[key]!;
}