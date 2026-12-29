/**
 * Available simulation levels displayed in the Level Select menu.
 */
export const LEVELS = Object.freeze([
  Object.freeze({
    id: 'vector-drift',
    code: 'SEC-01',
    name: 'Vector Drift',
    difficulty: 'Beginner',
    density: '1 Target',
    speedFactor: 1.0,
    timeLimit: 60,
    accent: '#38bdf8',
    description: 'Beginner arena with one target core and one glowing goal zone.',
  }),
  Object.freeze({
    id: 'orbital-pulse',
    code: 'SEC-02',
    name: 'Orbital Pulse',
    difficulty: 'Standard',
    density: 'Medium',
    speedFactor: 1.25,
    timeLimit: 80,
    accent: '#818cf8',
    description: 'Balanced high-elasticity chamber built for chain collisions.',
  }),
  Object.freeze({
    id: 'kinetic-core',
    code: 'SEC-03',
    name: 'Kinetic Core',
    difficulty: 'Veteran',
    density: 'High',
    speedFactor: 1.55,
    timeLimit: 95,
    accent: '#c084fc',
    description: 'Tight momentum field demanding fast spatial awareness.',
  }),
  Object.freeze({
    id: 'hyper-nexus',
    code: 'SEC-04',
    name: 'Hyper Nexus',
    difficulty: 'Apex',
    density: 'Extreme',
    speedFactor: 1.9,
    timeLimit: 110,
    accent: '#f472b6',
    description: 'Overclocked arena with relentless velocity and rapid impacts.',
  }),
]);

export const DEFAULT_LEVEL_ID = LEVELS[0].id;

/**
 * Looks up a level definition by ID, falling back to the first level.
 * @param {string} levelId
 */
export function getLevelById(levelId) {
  return LEVELS.find((level) => level.id === levelId) ?? LEVELS[0];
}

/**
 * Returns the next level definition in sequence (wrapping to the first level).
 * @param {string} levelId
 */
export function getNextLevel(levelId) {
  const index = LEVELS.findIndex((level) => level.id === levelId);
  if (index === -1) return LEVELS[0];
  return LEVELS[(index + 1) % LEVELS.length];
}
