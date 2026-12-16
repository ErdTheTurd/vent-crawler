/** Fixed NES-era palette — every pixel maps to one of these keys. */
export const PAL: Record<string, string> = {
  '.': '#0a0a14',
  '0': '#12121e',
  '1': '#1e1e32',
  '2': '#343452',
  '3': '#52526e',
  '4': '#767694',
  '5': '#a8a8be',
  '6': '#dcdce8',
  '7': '#f4f0e0',
  r: '#8c2828',
  R: '#c43838',
  o: '#b85018',
  O: '#e88030',
  y: '#c8a028',
  Y: '#f0d050',
  g: '#286838',
  G: '#40a050',
  b: '#183868',
  B: '#2868a8',
  c: '#288888',
  C: '#40b0b0',
  p: '#683868',
  P: '#9858a0',
  s: '#c89068',
  S: '#e8b088',
  k: '#a06848',
  K: '#784030',
  h: '#d0a878',
  H: '#885838',
  w: '#e0e0e8',
  W: '#ffffff',
};

export function pal(key: string): string {
  return PAL[key] ?? '#ff00ff';
}