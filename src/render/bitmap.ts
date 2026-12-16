import { palSolid } from './palette';

export type Bitmap = string[];

export interface PixelCanvas {
  w: number;
  h: number;
  data: (string | null)[][];
}

export function canvas(w: number, h: number): PixelCanvas {
  return { w, h, data: Array.from({ length: h }, () => Array<string | null>(w).fill(null)) };
}

export function blit(dest: PixelCanvas, src: Bitmap, dx: number, dy: number, transparent = '.'): void {
  for (let y = 0; y < src.length; y++) {
    const row = src[y]!;
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]!;
      if (ch === transparent) continue;
      const px = dx + x;
      const py = dy + y;
      if (px < 0 || py < 0 || px >= dest.w || py >= dest.h) continue;
      dest.data[py]![px] = ch;
    }
  }
}

export function bitmapToRows(bm: Bitmap): string {
  return bm.join('\n');
}

export function tintRows(bm: Bitmap, map: Record<string, string>): Bitmap {
  return bm.map((row) =>
    [...row].map((ch) => (ch === '.' ? '.' : (map[ch] ?? ch))).join(''),
  );
}

export function drawCanvas(ctx: CanvasRenderingContext2D, c: PixelCanvas, x: number, y: number, scale: number): void {
  for (let py = 0; py < c.h; py++) {
    for (let px = 0; px < c.w; px++) {
      const ch = c.data[py]![px];
      if (!ch || ch === '.') continue;
      ctx.fillStyle = palSolid(ch);
      ctx.fillRect(x + px * scale, y + py * scale, scale, scale);
    }
  }
}

export function drawBitmap(ctx: CanvasRenderingContext2D, bm: Bitmap, x: number, y: number, scale: number): void {
  for (let py = 0; py < bm.length; py++) {
    const row = bm[py]!;
    for (let px = 0; px < row.length; px++) {
      const ch = row[px]!;
      if (ch === '.') continue;
      ctx.fillStyle = palSolid(ch);
      ctx.fillRect(x + px * scale, y + py * scale, scale, scale);
    }
  }
}