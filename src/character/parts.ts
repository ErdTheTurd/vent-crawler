import type { Bitmap } from '../render/bitmap';

/** All tones stay inside the tight industrial palette. */
const SKIN: Record<number, { L: string; M: string; D: string }> = {
  0: { L: '5', M: '4', D: '3' }, // pale
  1: { L: '4', M: '3', D: 'r' }, // warm
  2: { L: '3', M: 'r', D: '2' }, // tan
  3: { L: 'r', M: '2', D: '1' }, // deep
};

const HAIR: Record<number, { L: string; M: string; D: string }> = {
  0: { L: '2', M: '1', D: '0' }, // ink
  1: { L: '3', M: '2', D: '1' }, // brown
  2: { L: 'r', M: '3', D: '2' }, // rust
  3: { L: '4', M: '3', D: '2' }, // dust
};

const TOP: Record<number, { L: string; M: string; D: string; A: string }> = {
  0: { L: '3', M: '2', D: '1', A: 'y' }, // coverall
  1: { L: '4', M: '3', D: '2', A: 'y' }, // vest
  2: { L: 'r', M: '3', D: '2', A: 'y' }, // jumpsuit
};

const PANTS: Record<number, { L: string; M: string; D: string }> = {
  0: { L: '3', M: '2', D: '1' },
  1: { L: '2', M: '1', D: '0' },
  2: { L: '3', M: '2', D: 'r' },
};

function empty(h: number, w = 16): Bitmap {
  return Array.from({ length: h }, () => '.'.repeat(w));
}

function put(out: Bitmap, src: Bitmap, ox: number, oy: number): void {
  for (let y = 0; y < src.length; y++) {
    const row = src[y]!;
    const ty = oy + y;
    if (ty < 0 || ty >= out.length) continue;
    const chars = [...out[ty]!];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]!;
      if (ch === '.') continue;
      const tx = ox + x;
      if (tx >= 0 && tx < chars.length) chars[tx] = ch;
    }
    out[ty] = chars.join('');
  }
}

function recolor(bm: Bitmap, map: Record<string, string>): Bitmap {
  return bm.map((row) => [...row].map((c) => map[c] ?? c).join(''));
}

/**
 * NES-style tech, 16×32.
 * Keys: 0 outline, L/M/D skin, w eye white, e pupil, n mouth,
 *       H/h/d hair (before recolor), T/t/u top, P/p/q pants, # shoe.
 */
const HEAD: Bitmap = [
  '...00000000.....',
  '..0LLLLLLLL0....',
  '.0LLLLLLLLLL0...',
  '.0LMLLLLLLML0...',
  '.0LLwweewwLL0...',
  '.0LL......LL0...',
  '.0LLLLnLLLLL0...',
  '.0LLMLLLLMLL0...',
  '..0LLLLLLLL0....',
  '...00MMMM00.....',
];

const HAIR_STYLE: Bitmap[] = [
  // buzz — tight cap
  [
    '...00000000.....',
    '..0HHHHHHHH0....',
    '.0HHhhhhhhHH0...',
    '.0HhHHHHHHhH0...',
    '.0H........H0...',
  ],
  // part — longer sides
  [
    '...00000000.....',
    '..0HHHHHHHH0....',
    '.0HHHHHHHHHH0...',
    '.0HHhhhHHHHH0...',
    '.0Hh......hH0...',
    '0HH........HH0..',
    '0H..........H0..',
  ],
  // mohawk
  [
    '.....0000.......',
    '....0HHHH0......',
    '...0HHHHHH0.....',
    '...0HHhhHH0.....',
    '..0HH....HH0....',
    '.0HH......HH0...',
  ],
];

const TORSO_ARMS: Bitmap[] = [
  // cyan cover — long sleeves, belt
  [
    '...00TTTT00.....',
    '..0TTttttTT0....',
    '.0TttttuuttT0...',
    '0TTttttttttTT0..',
    '0Tt0tttttt0tT0..',
    '0Tt0tttttt0tT0..',
    '0TT0tttttt0TT0..',
    '.00LttttttL00...',
    '..0LLLLLLLL0....',
    '...00PPPP00.....',
  ],
  // green vest — bare arms
  [
    '...00TTTT00.....',
    '..0TTuuuuTT0....',
    '..0TttttttT0....',
    '.0TTttttttTT0...',
    '.0Tt0tttt0tT0...',
    '.0TT0tttt0TT0...',
    '..00LttttL00....',
    '..0LL....LL0....',
    '..0LL....LL0....',
    '...00PPPP00.....',
  ],
  // orange jump
  [
    '...00TTTT00.....',
    '..0TTttttTT0....',
    '.0TttttuuttT0...',
    '0TTttttttttTT0..',
    '0Tt0tttttt0tT0..',
    '0Tt0tttttt0tT0..',
    '0TT0tttttt0TT0..',
    '.00LttttttL00...',
    '..0LLLLLLLL0....',
    '...00PPPP00.....',
  ],
];

const LEGS: Bitmap[] = [
  // grey work
  [
    '..0PPppppPP0....',
    '..0PPppppPP0....',
    '..0Pp0..0pP0....',
    '..0Pp0..0pP0....',
    '..0Pq0..0qP0....',
    '..0PP0..0PP0....',
    '..0##0..0##0....',
    '..0000..0000....',
  ],
  // overalls with bib straps
  [
    '..0PuPPPPPu0....',
    '..0PPppppPP0....',
    '..0PPppppPP0....',
    '..0Pp0..0pP0....',
    '..0Pq0..0qP0....',
    '..0PP0..0PP0....',
    '..0##0..0##0....',
    '..0000..0000....',
  ],
  // olive cargo pockets
  [
    '..0PPppppPP0....',
    '..0PpqqqqpP0....',
    '..0Pp0..0pP0....',
    '..0Pp0..0pP0....',
    '..0Pq0..0qP0....',
    '..0PP0..0PP0....',
    '..0##0..0##0....',
    '..0000..0000....',
  ],
];

const ACC: Record<string, { bm: Bitmap; oy: number }> = {
  headlamp: {
    oy: 0,
    bm: [
      '.....000000.....',
      '....0yyyyyy0....',
      '....0y5555y0....',
      '....0yyyyyy0....',
      '.....00yy00.....',
    ],
  },
  goggles: {
    oy: 5,
    bm: [
      '..000000000000..',
      '.0330033003330..',
      '.0355035503550..',
      '..000000000000..',
    ],
  },
  hardhat: {
    oy: 0,
    bm: [
      '.....000000.....',
      '....0yyyyyy0....',
      '...0y444444y0...',
      '..0yyyyyyyyyy0..',
      '...0000000000...',
    ],
  },
};

export function composePortrait(opts: {
  skin: number;
  hairStyle: number;
  hairColor: number;
  top: number;
  pants: number;
  accessory: string;
}): Bitmap {
  const sk = SKIN[opts.skin] ?? SKIN[1]!;
  const hr = HAIR[opts.hairColor] ?? HAIR[1]!;
  const tp = TOP[opts.top] ?? TOP[0]!;
  const pn = PANTS[opts.pants] ?? PANTS[0]!;

  const out = empty(32);

  // Head + face
  put(
    out,
    recolor(HEAD, {
      '0': '0',
      L: sk.L,
      M: sk.M,
      D: sk.D,
      w: '5',
      e: '0',
      n: sk.D,
    }),
    0,
    2,
  );

  // Hair over crown (after head so outline stays; face left open)
  put(
    out,
    recolor(HAIR_STYLE[opts.hairStyle] ?? HAIR_STYLE[0]!, {
      '0': '0',
      H: hr.L,
      h: hr.M,
      d: hr.D,
    }),
    0,
    1,
  );

  // Torso / arms
  put(
    out,
    recolor(TORSO_ARMS[opts.top] ?? TORSO_ARMS[0]!, {
      '0': '0',
      T: tp.L,
      t: tp.M,
      u: tp.A,
      L: sk.L,
      P: pn.L,
    }),
    0,
    12,
  );

  // Legs / shoes
  put(
    out,
    recolor(LEGS[opts.pants] ?? LEGS[0]!, {
      '0': '0',
      P: pn.L,
      p: pn.M,
      q: pn.D,
      u: tp.A,
      '#': '1',
    }),
    0,
    22,
  );

  const acc = ACC[opts.accessory];
  if (acc) put(out, acc.bm, 0, acc.oy);

  return out;
}

/**
 * First-person crawl hands — palms down, fingers toward the duct.
 * Wide palms, short stubby fingers (not tentacles), sleeve at screen edge.
 * 80×16. Sleeve color matches chosen top.
 */
export function composeHands(skin: number, top: number): Bitmap {
  const sk = SKIN[skin] ?? SKIN[1]!;
  const tp = TOP[top] ?? TOP[0]!;

  // Top→bottom: 4 short fingers, flat palm (no face-like dots), cuff, sleeve.
  // Left ~cols 4-19, right ~cols 50-65. Thumb on the outer side of each hand.
  const raw: Bitmap = [
    '................................................................................',
    '....0.0.0.0..............................................0.0.0.0................',
    '...0L0L0L0L0............................................0L0L0L0L0...............',
    '...0L0L0L0L0............................................0L0L0L0L0...............',
    '...0LLLLLLLL0..........................................0LLLLLLLL0...............',
    '...0LLLLLLLL0..........................................0LLLLLLLL0...............',
    '....0LLLLLL0............................................0LLLLLL0................',
    '....0LLLLLL0............................................0LLLLLL0................',
    '....00uuuu00............................................00uuuu00................',
    '....0TttttT0............................................0TttttT0................',
    '...0TttttttT0..........................................0TttttttT0...............',
    '...0TTttttTT0..........................................0TTttttTT0...............',
    '....0TTTTTT0............................................0TTTTTT0................',
    '....00000000............................................00000000................',
    '................................................................................',
    '................................................................................',
  ];

  return recolor(raw, {
    '0': '0',
    T: tp.L,
    t: tp.M,
    u: tp.A,
    L: sk.L,
    M: sk.M,
    D: sk.D,
  });
}
