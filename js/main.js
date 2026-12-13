import { InputManager } from './core/InputManager.js';
import { LevelManager } from './core/LevelManager.js';
import { CanvasRenderer } from './core/CanvasRenderer.js';
import { GameManager } from './core/GameManager.js';
import { HUDController } from './ui/HUDController.js';
import { ModalController } from './ui/ModalController.js';
import { MenuController } from './ui/MenuController.js';
import { AudioManager } from './utils/audioManager.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Game canvas element #game-canvas not found.');
  }

  const inputManager = new InputManager();
  const levelManager = new LevelManager();
  const renderer = new CanvasRenderer(canvas);
  const audioManager = new AudioManager();
  const hudController = new HUDController();
  const modalController = new ModalController();
  const menuController = new MenuController({
    levelManager,
    audioManager,
    modalController
  });

  const game = new GameManager({
    inputManager,
    levelManager,
    renderer,
    audioManager,
    hudController,
    modalController,
    menuController
  });

  game.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
