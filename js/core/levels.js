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
    density: '2 Targets · Shifting Barriers',
    speedFactor: 1.25,
    timeLimit: 55,
    accent: '#818cf8',
    description: 'Two targets, shifting barriers, and a 55s countdown challenge.',
  }),
  Object.freeze({
    id: 'kinetic-core',
    code: 'SEC-03',
    name: 'Kinetic Core',
    difficulty: 'Difficult',
    density: '3 Targets · 4 Moving Barriers',
    speedFactor: 1.55,
    timeLimit: 75,
    accent: '#c084fc',
    description: 'Three targets, three goal zones, and four crossing moving barriers.',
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

const PROGRESS_STORAGE_KEY = 'collision-arena:progress:v1';
const UNLOCKED_STORAGE_KEY = 'collision-arena:unlocked:v1';

/**
 * Returns the next level definition in sequence (wrapping to the first level).
 * @param {string} levelId
 */
export function getNextLevel(levelId) {
  const index = LEVELS.findIndex((level) => level.id === levelId);
  if (index === -1) return LEVELS[0];
  return LEVELS[(index + 1) % LEVELS.length];
}

/**
 * Returns the 1-based level number (e.g., 1 for SEC-01).
 * @param {string} levelId
 */
export function getLevelNumber(levelId) {
  const index = LEVELS.findIndex((level) => level.id === levelId);
  return index === -1 ? 1 : index + 1;
}

/**
 * Loads unlocked level IDs from localStorage (Level 1 is always unlocked).
 * @returns {Set<string>}
 */
export function loadUnlockedLevels() {
  const unlocked = new Set([DEFAULT_LEVEL_ID]);
  try {
    const raw = window.localStorage.getItem(UNLOCKED_STORAGE_KEY);
    if (!raw) return unlocked;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const id of parsed) unlocked.add(id);
    }
  } catch {
    // Ignore storage errors.
  }
  return unlocked;
}

/**
 * Unlocks a specific level ID and persists to localStorage.
 * @param {string} levelId
 * @returns {Set<string>}
 */
export function unlockLevel(levelId) {
  const unlocked = loadUnlockedLevels();
  unlocked.add(levelId);
  try {
    window.localStorage.setItem(UNLOCKED_STORAGE_KEY, JSON.stringify([...unlocked]));
  } catch {
    // Ignore storage errors.
  }
  return unlocked;
}

/**
 * Unlocks all available levels and persists to localStorage.
 * @returns {Set<string>}
 */
export function unlockAllLevels() {
  const unlocked = new Set(LEVELS.map((l) => l.id));
  try {
    window.localStorage.setItem(UNLOCKED_STORAGE_KEY, JSON.stringify([...unlocked]));
  } catch {
    // Ignore storage errors.
  }
  return unlocked;
}

/**
 * Checks whether a level is currently unlocked.
 * @param {string} levelId
 * @returns {boolean}
 */
export function isLevelUnlocked(levelId) {
  return loadUnlockedLevels().has(levelId);
}

/**
 * Loads completed level IDs from localStorage.
 * @returns {Set<string>}
 */
export function loadCompletedLevels() {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

/**
 * Marks a level ID as completed, unlocks the next level, and persists to localStorage.
 * @param {string} levelId
 */
export function markLevelCompleted(levelId) {
  const completed = loadCompletedLevels();
  completed.add(levelId);
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify([...completed]));
  } catch {
    // Ignore storage errors (private browsing, quota limits, etc.).
  }
  const next = getNextLevel(levelId);
  if (next && next.id !== DEFAULT_LEVEL_ID) {
    unlockLevel(next.id);
  }
  return completed;
}
