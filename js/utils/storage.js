const STORAGE_KEY = 'collision_arena_g0414_v1';

const DEFAULT_STATE = {
  unlockedLevel: 1,
  highScores: {
    1: 0,
    2: 0,
    3: 0,
    4: 0
  },
  completedLevels: {
    1: false,
    2: false,
    3: false,
    4: false
  },
  bestTimes: {
    1: null,
    2: null,
    3: null,
    4: null
  },
  settings: {
    masterVolume: 0.8,
    sfxEnabled: true,
    musicEnabled: true,
    reducedMotion: false
  }
};

let memoryFallback = structuredClone(DEFAULT_STATE);

function getLocalStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function mergeWithDefaults(parsed) {
  return {
    unlockedLevel: Math.max(1, Math.min(4, Number(parsed?.unlockedLevel) || 1)),
    highScores: { ...DEFAULT_STATE.highScores, ...(parsed?.highScores || {}) },
    completedLevels: { ...DEFAULT_STATE.completedLevels, ...(parsed?.completedLevels || {}) },
    bestTimes: { ...DEFAULT_STATE.bestTimes, ...(parsed?.bestTimes || {}) },
    settings: { ...DEFAULT_STATE.settings, ...(parsed?.settings || {}) }
  };
}

/**
 * Loads saved campaign progress and user settings.
 * @returns {typeof DEFAULT_STATE}
 */
export function loadProgress() {
  const ls = getLocalStorage();
  if (!ls) {
    return structuredClone(memoryFallback);
  }
  try {
    const raw = ls.getItem(STORAGE_KEY);
    if (!raw) {
      return structuredClone(DEFAULT_STATE);
    }
    return mergeWithDefaults(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

/**
 * Persists campaign progress and user settings.
 * @param {typeof DEFAULT_STATE} data
 */
export function saveProgress(data) {
  const safeData = mergeWithDefaults(data);
  memoryFallback = structuredClone(safeData);
  const ls = getLocalStorage();
  if (!ls) return;
  try {
    ls.setItem(STORAGE_KEY, JSON.stringify(safeData));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

/**
 * Records a completed level, updates high score, best remaining time, and unlocks next level.
 * @param {number} levelId
 * @param {number} score
 * @param {number} timeRemaining
 * @returns {{ state: typeof DEFAULT_STATE, isNewHighScore: boolean }}
 */
export function recordLevelCompletion(levelId, score, timeRemaining) {
  const state = loadProgress();
  const prevBest = state.highScores[levelId] || 0;
  const isNewHighScore = score > prevBest;

  if (isNewHighScore) {
    state.highScores[levelId] = score;
  }

  state.completedLevels[levelId] = true;

  if (levelId < 4 && state.unlockedLevel < levelId + 1) {
    state.unlockedLevel = levelId + 1;
  }

  const prevTime = state.bestTimes[levelId];
  if (prevTime === null || timeRemaining > prevTime) {
    state.bestTimes[levelId] = Math.round(timeRemaining);
  }

  saveProgress(state);
  return { state, isNewHighScore };
}

/**
 * Updates and saves user settings.
 * @param {Partial<typeof DEFAULT_STATE.settings>} partialSettings
 * @returns {typeof DEFAULT_STATE}
 */
export function updateSettings(partialSettings) {
  const state = loadProgress();
  state.settings = { ...state.settings, ...partialSettings };
  saveProgress(state);
  return state;
}

/**
 * Computes total campaign high score across all levels.
 * @param {typeof DEFAULT_STATE} [state]
 * @returns {number}
 */
export function getTotalHighScore(state = loadProgress()) {
  return Object.values(state.highScores).reduce((sum, val) => sum + (Number(val) || 0), 0);
}

/**
 * Resets campaign progress while preserving user audio/accessibility settings.
 * @returns {typeof DEFAULT_STATE}
 */
export function resetCampaignProgress() {
  const current = loadProgress();
  const reset = {
    ...structuredClone(DEFAULT_STATE),
    settings: current.settings
  };
  saveProgress(reset);
  return reset;
}
