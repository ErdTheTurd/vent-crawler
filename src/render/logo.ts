import { palSolid } from './palette';

/** Hand-cut title glyphs, 8×10, VENT letters. */
const LETTER: Record<string, string[]> = {
  V: [
    '##....##',
    '##....##',
    '##....##',
    '##....##',
    '.##..##.',
    '.##..##.',
    '..####..',
    '..####..',
    '...##...',
    '...##...',
  ],
  E: [
    '########',
    '########',
    '##......',
    '##......',
    '######..',
    '######..',
    '##......',
    '##......',
    '########',
    '########',
  ],
  N: [
    '##....##',
    '###...##',
    '####..##',
    '##.#..##',
    '##..#.##',
    '##...###',
    '##....##',
    '##....##',
    '##....##',
    '##....##',
  ],
  T: [
    '########',
    '########',
    '...##...',
    '...##...',
    '...##...',
    '...##...',
    '...##...',
    '...##...',
    '...##...',
    '...##...',
  ],
  C: [
    '.######.',
    '########',
    '##....##',
    '##......',
    '##......',
    '##......',
    '##......',
    '##....##',
    '########',
    '.######.',
  ],
  R: [
    '#######.',
    '########',
    '##....##',
    '##....##',
    '#######.',
    '######..',
    '##..##..',
    '##...##.',
    '##....##',
    '##....##',
  ],
  A: [
    '..####..',
    '.######.',
    '##....##',
    '##....##',
    '########',
    '########',
    '##....##',
    '##....##',
    '##....##',
    '##....##',
  ],
  W: [
    '##....##',
    '##....##',
    '##....##',
    '##....##',
    '##.##.##',
    '##.##.##',
    '########',
    '.##..##.',
    '##....##',
    '##....##',
  ],
  L: [
    '##......',
    '##......',
    '##......',
    '##......',
    '##......',
    '##......',
    '##......',
    '##......',
    '########',
    '########',
  ],
};

export function drawLogoWord(
  ctx: CanvasRenderingContext2D,
  word: string,
  cx: number,
  y: number,
  face: string,
  shade: string,
  scale: number,
): void {
  const gap = 2 * scale;
  const letterW = 8 * scale;
  const total = word.length * letterW + (word.length - 1) * gap;
  let x = Math.floor(cx - total / 2);
  for (const ch of word) {
    const g = LETTER[ch];
    if (!g) {
      x += letterW + gap;
      continue;
    }
    // Shadow only downward (no X offset) so diagonals like V stay symmetric.
    for (let row = 0; row < g.length; row++) {
      const line = g[row]!;
      for (let col = 0; col < line.length; col++) {
        if (line[col] !== '#') continue;
        ctx.fillStyle = palSolid(shade);
        ctx.fillRect(x + col * scale, y + row * scale + Math.max(1, Math.floor(scale / 3)), scale, scale);
      }
    }
    for (let row = 0; row < g.length; row++) {
      const line = g[row]!;
      for (let col = 0; col < line.length; col++) {
        if (line[col] !== '#') continue;
        ctx.fillStyle = palSolid(face);
        ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
      }
    }
    x += letterW + gap;
  }
}