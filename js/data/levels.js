/**
 * Level definitions for Collision Arena (G0414).
 * Coordinates operate in a 960x600 logical arena space.
 */
export const DEFAULT_ARENA_BOUNDS = {
  x: 24,
  y: 24,
  width: 912,
  height: 552
};

export const LEVELS = [
  {
    id: 1,
    name: 'Training Arena',
    difficulty: 'Easy',
    description: 'Spacious arena with interactive guidance. Push both targets into their matching zones.',
    timeLimit: 180,
    requiredScore: 0,
    hasTutorial: true,
    bounds: { ...DEFAULT_ARENA_BOUNDS },
    player: { x: 150, y: 300, radius: 22, mass: 2.2 },
    targets: [
      { id: 1, x: 390, y: 205, radius: 20, mass: 1.3, assignedZoneId: 1 },
      { id: 2, x: 390, y: 395, radius: 20, mass: 1.3, assignedZoneId: 2 }
    ],
    zones: [
      { id: 1, x: 770, y: 205, radius: 38, captureSpeedLimit: 240, settleDuration: 0.1 },
      { id: 2, x: 770, y: 395, radius: 38, captureSpeedLimit: 240, settleDuration: 0.1 }
    ],
    obstacles: []
  },
  {
    id: 2,
    name: 'Obstacle Arena',
    difficulty: 'Medium',
    description: 'Navigate static barriers and narrow corridors to bank three targets into position.',
    timeLimit: 110,
    requiredScore: 0,
    hasTutorial: false,
    bounds: { ...DEFAULT_ARENA_BOUNDS },
    player: { x: 110, y: 300, radius: 22, mass: 2.2 },
    targets: [
      { id: 1, x: 225, y: 170, radius: 19, mass: 1.4, assignedZoneId: 1 },
      { id: 2, x: 455, y: 300, radius: 19, mass: 1.5, assignedZoneId: 2 },
      { id: 3, x: 225, y: 430, radius: 19, mass: 1.4, assignedZoneId: 3 }
    ],
    zones: [
      { id: 1, x: 800, y: 130, radius: 34, captureSpeedLimit: 210, settleDuration: 0.12 },
      { id: 2, x: 825, y: 300, radius: 34, captureSpeedLimit: 210, settleDuration: 0.12 },
      { id: 3, x: 800, y: 470, radius: 34, captureSpeedLimit: 210, settleDuration: 0.12 }
    ],
    obstacles: [
      { id: 'l2-baffle-top', kind: 'static', x: 325, y: 96, width: 28, height: 150 },
      { id: 'l2-baffle-bot', kind: 'static', x: 325, y: 354, width: 28, height: 150 },
      { id: 'l2-pillar-top', kind: 'static', x: 525, y: 24, width: 26, height: 105 },
      { id: 'l2-pillar-bot', kind: 'static', x: 525, y: 471, width: 26, height: 105 },
      { id: 'l2-center-wall', kind: 'static', x: 630, y: 215, width: 28, height: 170 }
    ]
  },
  {
    id: 3,
    name: 'Shifting Arena',
    difficulty: 'Medium-Hard',
    description: 'Master moving barriers and shifting corridor gates to guide four targets home.',
    timeLimit: 95,
    requiredScore: 0,
    hasTutorial: false,
    bounds: { ...DEFAULT_ARENA_BOUNDS },
    player: { x: 105, y: 300, radius: 22, mass: 2.2 },
    targets: [
      { id: 1, x: 200, y: 155, radius: 18, mass: 1.4, assignedZoneId: 1 },
      { id: 2, x: 200, y: 445, radius: 18, mass: 1.4, assignedZoneId: 2 },
      { id: 3, x: 565, y: 175, radius: 18, mass: 1.5, assignedZoneId: 3 },
      { id: 4, x: 565, y: 425, radius: 18, mass: 1.5, assignedZoneId: 4 }
    ],
    zones: [
      { id: 1, x: 825, y: 110, radius: 32, captureSpeedLimit: 190, settleDuration: 0.14 },
      { id: 2, x: 825, y: 490, radius: 32, captureSpeedLimit: 190, settleDuration: 0.14 },
      { id: 3, x: 805, y: 235, radius: 32, captureSpeedLimit: 190, settleDuration: 0.14 },
      { id: 4, x: 805, y: 365, radius: 32, captureSpeedLimit: 190, settleDuration: 0.14 }
    ],
    obstacles: [
      { id: 'l3-wall-top', kind: 'static', x: 295, y: 24, width: 26, height: 125 },
      { id: 'l3-wall-bot', kind: 'static', x: 295, y: 451, width: 26, height: 125 },
      {
        id: 'l3-shift-top',
        kind: 'shifting',
        x: 470,
        y: 24,
        width: 26,
        height: 70,
        shiftHeight: 125,
        speed: 1.35,
        phase: 0
      },
      {
        id: 'l3-shift-bot',
        kind: 'shifting',
        x: 470,
        y: 506,
        width: 26,
        height: 70,
        rangeY: -125,
        shiftHeight: 125,
        speed: 1.35,
        phase: 0
      },
      {
        id: 'l3-mover-1',
        kind: 'moving',
        x: 355,
        y: 170,
        width: 24,
        height: 95,
        rangeY: 165,
        speed: 1.6,
        phase: 0.4
      },
      {
        id: 'l3-mover-2',
        kind: 'moving',
        x: 655,
        y: 130,
        width: 24,
        height: 95,
        rangeY: 235,
        speed: 1.8,
        phase: 2.2
      }
    ]
  },
  {
    id: 4,
    name: 'Ultimate Collision Arena',
    difficulty: 'Hard',
    description: 'Precision gauntlet with five targets, shifting dividers, patrol barriers, and a 3,750-point requirement.',
    timeLimit: 90,
    requiredScore: 3750,
    hasTutorial: false,
    bounds: { ...DEFAULT_ARENA_BOUNDS },
    player: { x: 96, y: 300, radius: 22, mass: 2.2 },
    targets: [
      { id: 1, x: 175, y: 110, radius: 18, mass: 1.35, assignedZoneId: 1 },
      { id: 2, x: 175, y: 490, radius: 18, mass: 1.35, assignedZoneId: 2 },
      { id: 3, x: 375, y: 300, radius: 18, mass: 1.5, assignedZoneId: 3 },
      { id: 4, x: 520, y: 110, radius: 18, mass: 1.4, assignedZoneId: 4 },
      { id: 5, x: 520, y: 490, radius: 18, mass: 1.4, assignedZoneId: 5 }
    ],
    zones: [
      { id: 1, x: 855, y: 90, radius: 29, captureSpeedLimit: 165, settleDuration: 0.16 },
      { id: 2, x: 855, y: 510, radius: 29, captureSpeedLimit: 165, settleDuration: 0.16 },
      { id: 3, x: 865, y: 300, radius: 29, captureSpeedLimit: 165, settleDuration: 0.16 },
      { id: 4, x: 675, y: 90, radius: 29, captureSpeedLimit: 165, settleDuration: 0.16 },
      { id: 5, x: 675, y: 510, radius: 29, captureSpeedLimit: 165, settleDuration: 0.16 }
    ],
    obstacles: [
      { id: 'l4-wall-1', kind: 'static', x: 250, y: 24, width: 24, height: 110 },
      { id: 'l4-wall-2', kind: 'static', x: 250, y: 466, width: 24, height: 110 },
      { id: 'l4-island', kind: 'static', x: 460, y: 250, width: 70, height: 100 },
      { id: 'l4-pocket-top', kind: 'static', x: 700, y: 155, width: 100, height: 22 },
      { id: 'l4-pocket-bot', kind: 'static', x: 700, y: 423, width: 100, height: 22 },
      {
        id: 'l4-shift-top',
        kind: 'shifting',
        x: 350,
        y: 145,
        width: 80,
        height: 24,
        rangeX: 70,
        shiftWidth: -30,
        speed: 1.5,
        phase: 0
      },
      {
        id: 'l4-shift-bot',
        kind: 'shifting',
        x: 350,
        y: 431,
        width: 80,
        height: 24,
        rangeX: 70,
        shiftWidth: -30,
        speed: 1.5,
        phase: 3.14
      },
      {
        id: 'l4-mover-left',
        kind: 'moving',
        x: 295,
        y: 195,
        width: 22,
        height: 85,
        rangeY: 125,
        speed: 1.85,
        phase: 0.5
      },
      {
        id: 'l4-mover-mid',
        kind: 'moving',
        x: 590,
        y: 105,
        width: 22,
        height: 100,
        rangeY: 290,
        speed: 2.0,
        phase: 1.2
      },
      {
        id: 'l4-mover-right',
        kind: 'moving',
        x: 745,
        y: 215,
        width: 22,
        height: 75,
        rangeY: 95,
        speed: 2.1,
        phase: 2.4
      }
    ]
  }
];
