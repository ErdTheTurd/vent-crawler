import type { Enemy, VentMap } from './types';

function parse(rows: string[], meta: Omit<VentMap, 'w' | 'h' | 'cells'>): VentMap {
  const h = rows.length;
  const w = rows[0]!.length;
  const cells = rows.join('').split('').map((ch) => {
    const n = Number(ch);
    return (Number.isFinite(n) ? n : 1) as VentMap['cells'][0];
  });
  return { w, h, cells, ...meta };
}

const L1 = parse(
  [
    '13231323132313231323',
    '10000000000000000071',
    '10222220133310222201',
    '10000000100010000001',
    '13110113110001113101',
    '10000000000000000001',
    '10211111101111111201',
    '10000000010000000001',
    '10131111010001113101',
    '10000001000001000001',
    '13211101088880111223',
    '10000001000001000001',
    '10111113011113011101',
    '10000000000000000001',
    '13231323132313231323',
  ],
  {
    spawnX: 1.5,
    spawnY: 1.5,
    spawnAngle: 0,
    name: 'INTAKE',
    storyBeat: 'Breeze locked the lower vents. Grab the relay bolt.',
    goalText: 'SHAFT LIFT',
  },
);

const L2 = parse(
  [
    '132313231323132313231',
    '188000000000000000001',
    '101111111011111111101',
    '100000000100000000001',
    '101311110100011131101',
    '100000010000010000001',
    '105555501000010000001',
    '101111110111110111101',
    '100000000000000000001',
    '101311111111111113101',
    '100000000000000077001',
    '132313231323132313231',
  ],
  {
    spawnX: 1.5,
    spawnY: 1.5,
    spawnAngle: 0,
    name: 'CROSSOVER',
    storyBeat: 'Fan still spinning. Trip the breaker. Grab a spare fuse.',
    goalText: 'FAN AND FUSE',
  },
);

const L3 = parse(
  [
    '132313231323132313231',
    '177000000000000000071',
    '106666660666666066601',
    '100000000100000000001',
    '101311110100011131101',
    '100000010000010000001',
    '101111010000010111101',
    '100000010000010000001',
    '101311110111110113101',
    '100000000000000000001',
    '101111111111111111101',
    '100000000000000088801',
    '132313231323132313231',
  ],
  {
    spawnX: 1.5,
    spawnY: 1.5,
    spawnAngle: 0,
    name: 'PLENUM',
    storyBeat: 'Heat bleed above the servers. Mira is past the last grate.',
    goalText: 'ROOF HATCH',
  },
);

export const LEVELS: VentMap[] = [L1, L2, L3];

export function enemiesForLevel(idx: number): Enemy[] {
  if (idx === 0) {
    return [
      { id: 1, kind: 'rat', x: 8.5, y: 5.5, angle: 0, hp: 1, alert: 0 },
      { id: 2, kind: 'rat', x: 14.5, y: 9.5, angle: 0, hp: 1, alert: 0 },
      { id: 3, kind: 'rat', x: 5.5, y: 12.5, angle: 0, hp: 1, alert: 0 },
    ];
  }
  if (idx === 1) {
    return [
      {
        id: 10,
        kind: 'drone',
        x: 10.5,
        y: 6.5,
        angle: 0,
        hp: 2,
        alert: 0,
        patrol: { ax: 10.5, ay: 6.5, bx: 16.5, by: 6.5, t: 0 },
      },
      { id: 11, kind: 'rat', x: 4.5, y: 9.5, angle: 0, hp: 1, alert: 0 },
    ];
  }
  return [
    { id: 20, kind: 'rat', x: 7.5, y: 5.5, angle: 0, hp: 1, alert: 0 },
    { id: 21, kind: 'rat', x: 15.5, y: 8.5, angle: 0, hp: 1, alert: 0 },
    {
      id: 22,
      kind: 'drone',
      x: 12.5,
      y: 10.5,
      angle: 0,
      hp: 2,
      alert: 0,
      patrol: { ax: 8.5, ay: 10.5, bx: 16.5, by: 10.5, t: 0.5 },
    },
  ];
}

export const STORY_PAGES: string[][] = [
  [
    'HELIO TOWER',
    'NIGHT SHIFT',
    '',
    'Coolant leak. Breeze, the climate',
    'brain, locked the whole tower.',
    'Elevators dead.',
    '',
    'Mira pinged from the executive',
    'plenum. Trapped. Low air.',
    '',
    'Only clean path up is the vents.',
    'Headlamp. Wrench. In you go.',
  ],
];