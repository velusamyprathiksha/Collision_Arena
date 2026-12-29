const STORAGE_KEY = 'collision-arena:settings:v1';

/**
 * @typedef {{
 *   soundEnabled: boolean,
 *   volume: number,
 *   showGrid: boolean,
 *   reducedEffects: boolean,
 *   difficulty: 'standard' | 'overdrive' | 'apex',
 * }} ArenaSettings
 */

/** @type {Readonly<ArenaSettings>} */
export const DEFAULT_SETTINGS = Object.freeze({
  soundEnabled: true,
  volume: 70,
  showGrid: true,
  reducedEffects: false,
  difficulty: 'standard',
});

const VALID_DIFFICULTIES = new Set(['standard', 'overdrive', 'apex']);

/**
 * Loads saved settings from localStorage with safe fallbacks.
 * @returns {ArenaSettings}
 */
export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);

    return {
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.min(100, Math.max(0, Math.round(parsed.volume)))
          : DEFAULT_SETTINGS.volume,
      showGrid:
        typeof parsed.showGrid === 'boolean'
          ? parsed.showGrid
          : DEFAULT_SETTINGS.showGrid,
      reducedEffects:
        typeof parsed.reducedEffects === 'boolean'
          ? parsed.reducedEffects
          : DEFAULT_SETTINGS.reducedEffects,
      difficulty: VALID_DIFFICULTIES.has(parsed.difficulty)
        ? parsed.difficulty
        : DEFAULT_SETTINGS.difficulty,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Persists user settings to localStorage.
 * @param {ArenaSettings} settings
 */
export function saveSettings(settings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors (private browsing, quota limits, etc.).
  }
}
