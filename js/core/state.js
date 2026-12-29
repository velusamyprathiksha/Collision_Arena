import { APP_SCREEN, GAME_STATUS } from './config.js';
import { DEFAULT_LEVEL_ID } from './levels.js';
import { loadSettings } from './settings.js';

/**
 * Creates a fresh application state object.
 * @param {{
 *   screen?: string,
 *   selectedLevelId?: string,
 *   settings?: import('./settings.js').ArenaSettings,
 * }=} overrides
 * @returns {{
 *   screen: string,
 *   status: string,
 *   selectedLevelId: string,
 *   settings: import('./settings.js').ArenaSettings,
 *   entities: Array<import('../entities/entity.js').Entity>,
 *   player: import('../entities/player.js').Player | null,
 *   targets: Array<import('../entities/target.js').Target>,
 *   collisionCount: number,
 *   fps: number,
 * }}
 */
export function createInitialState(overrides = {}) {
  return {
    screen: overrides.screen ?? APP_SCREEN.MENU,
    status: GAME_STATUS.READY,
    selectedLevelId: overrides.selectedLevelId ?? DEFAULT_LEVEL_ID,
    settings: overrides.settings ?? loadSettings(),
    entities: [],
    player: null,
    targets: [],
    collisionCount: 0,
    fps: 0,
  };
}
