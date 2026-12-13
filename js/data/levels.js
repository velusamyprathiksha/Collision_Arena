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
  }
];
