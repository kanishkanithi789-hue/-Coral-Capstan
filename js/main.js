import { GameEngine } from './engine.js';
import { LEVELS } from './levels.js';

const canvas = document.getElementById('game-canvas');
const hudLevel = document.getElementById('hud-level');
const hudScore = document.getElementById('hud-score');
const hudTime = document.getElementById('hud-time');
const hudChain = document.getElementById('hud-chain');

const overlay = document.getElementById('overlay');
const overlayKicker = document.getElementById('overlay-kicker');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const btnPrimary = document.getElementById('btn-primary');
const btnReset = document.getElementById('btn-reset');

let engine;

function showOverlay({ kicker, title, desc, buttonText, onAction }) {
  overlayKicker.textContent = kicker;
  overlayTitle.textContent = title;
  overlayDesc.textContent = desc;
  btnPrimary.textContent = buttonText;
  btnPrimary.onclick = () => {
    overlay.classList.add('hidden');
    onAction();
  };
  overlay.classList.remove('hidden');
}

engine = new GameEngine(canvas, {
  onUpdate({ level, totalLevels, score, time, chain }) {
    hudLevel.textContent = `${level} / ${totalLevels}`;
    hudScore.textContent = String(score);
    hudTime.textContent = `${time.toFixed(1)}s`;
    hudChain.textContent = chain;
  },
  onLevelComplete(completedLevel, score) {
    showOverlay({
      kicker: `LEVEL ${completedLevel} COMPLETE`,
      title: 'Berth Secured!',
      desc: `Current Score: ${score}. Ready for Level ${completedLevel + 1}: ${LEVELS[completedLevel].name}?`,
      buttonText: 'Next Level',
      onAction: () => {
        engine.loadLevel(completedLevel);
        engine.start();
      },
    });
  },
  onGameOver(title, desc) {
    showOverlay({
      kicker: 'HARBOR INCIDENT',
      title,
      desc,
      buttonText: 'Retry Level',
      onAction: () => {
        engine.loadLevel(engine.levelIndex);
        engine.start();
      },
    });
  },
  onVictory(finalScore) {
    showOverlay({
      kicker: 'ALL 5 LEVELS CLEARED',
      title: 'Master Harbor Pilot!',
      desc: `You guided every barge safely through the coral reef. Final Score: ${finalScore}.`,
      buttonText: 'Play Again',
      onAction: () => {
        engine.score = 0;
        engine.loadLevel(0);
        engine.start();
      },
    });
  },
});

btnPrimary.onclick = () => {
  overlay.classList.add('hidden');
  engine.start();
};

btnReset.onclick = () => {
  overlay.classList.add('hidden');
  engine.loadLevel(engine.levelIndex);
  engine.start();
};
