import { APP_SCREEN, GAME_STATUS } from './config.js';
import { DEFAULT_LEVEL_ID, getLevelById } from './levels.js';
import { loadSettings } from './settings.js';

/**
 * Creates a fresh application state object.
 * @param {{
 *   screen?: string,
 *   selectedLevelId?: string,
 *   settings?: import('./settings.js').ArenaSettings,
 *   bestScore?: number,
 * }=} overrides
 * @returns {{
 *   screen: string,
 *   status: string,
 *   selectedLevelId: string,
 *   settings: import('./settings.js').ArenaSettings,
 *   entities: Array<import('../entities/entity.js').Entity>,
 *   player: import('../entities/player.js').Player | null,
 *   targets: Array<import('../entities/target.js').Target>,
 *   obstacles: Array<import('../entities/obstacle.js').Obstacle>,
 *   goalZones: Array<import('../entities/goalZone.js').GoalZone>,
 *   goalsPlaced: number,
 *   score: number,
 *   bestScore: number,
 *   lastTimeBonus: number,
 *   combo: number,
 *   elapsedTime: number,
 *   timeLimit: number,
 *   timeRemaining: number,
 *   roundComplete: boolean,
 *   collisionCount: number,
 *   fps: number,
 * }}
 */
export function createInitialState(overrides = {}) {
  const selectedLevelId = overrides.selectedLevelId ?? DEFAULT_LEVEL_ID;
  const level = getLevelById(selectedLevelId);
  const timeLimit = level.timeLimit ?? 60;

  return {
    screen: overrides.screen ?? APP_SCREEN.MENU,
    status: GAME_STATUS.READY,
    selectedLevelId,
    settings: overrides.settings ?? loadSettings(),
    entities: [],
    player: null,
    targets: [],
    obstacles: [],
    goalZones: [],
    goalsPlaced: 0,
    score: 0,
    bestScore: overrides.bestScore ?? 0,
    lastTimeBonus: 0,
    combo: 1,
    elapsedTime: 0,
    timeLimit,
    timeRemaining: timeLimit,
    roundComplete: false,
    collisionCount: 0,
    fps: 0,
  };
}

/**
 * Detects whether all goal zones in the current level have been locked.
 * @param {ReturnType<typeof createInitialState>} state
 * @returns {boolean}
 */
export function isLevelComplete(state) {
  const total = state.goalZones?.length ?? 0;
  return total > 0 && state.goalsPlaced >= total;
}
