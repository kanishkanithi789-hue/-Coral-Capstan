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
const overlayExtra = document.getElementById('overlay-extra');
const btnPrimary = document.getElementById('btn-primary');
const btnSecondary = document.getElementById('btn-secondary');

const btnReset = document.getElementById('btn-reset');
const btnPause = document.getElementById('btn-pause');
const btnLevels = document.getElementById('btn-levels');
const btnSettings = document.getElementById('btn-settings');

let engine;

function showOverlay({ kicker, title, desc, buttonText, onAction, secondaryText = '', onSecondary = null, extraHtml = '' }) {
  overlayKicker.textContent = kicker;
  overlayTitle.textContent = title;
  overlayDesc.textContent = desc;
  overlayExtra.innerHTML = extraHtml;

  btnPrimary.textContent = buttonText;
  btnPrimary.onclick = () => {
    overlay.classList.add('hidden');
    onAction();
  };

  if (secondaryText && onSecondary) {
    btnSecondary.textContent = secondaryText;
    btnSecondary.classList.remove('hidden');
    btnSecondary.onclick = onSecondary;
  } else {
    btnSecondary.classList.add('hidden');
  }

  overlay.classList.remove('hidden');
}

function showMainMenu() {
  engine.status = 'menu';
  showOverlay({
    kicker: 'GAME ID: G0717',
    title: 'Coral Capstan',
    desc: 'Navigate the bioluminescent reef, connect anchor chains, wind capstans, and haul each heavy barge to its destination.',
    buttonText: 'Start Harbor Shift',
    onAction: () => {
      engine.score = 0;
      engine.loadLevel(0);
      engine.start();
    },
    secondaryText: 'Level Select',
    onSecondary: showLevelSelect,
  });
}

function showLevelSelect() {
  engine.status = 'menu';
  const buttons = LEVELS.map(
    (lvl, i) => `<button type="button" class="level-btn" data-idx="${i}">L${i + 1}: ${lvl.name}</button>`
  ).join('');

  showOverlay({
    kicker: 'SELECT BERTH',
    title: 'Level Select',
    desc: 'Choose any of the 5 playable reef levels.',
    extraHtml: `<div class="level-grid">${buttons}</div>`,
    buttonText: 'Back to Menu',
    onAction: showMainMenu,
  });

  overlayExtra.querySelectorAll('.level-btn').forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.idx);
      overlay.classList.add('hidden');
      engine.loadLevel(idx);
      engine.start();
    };
  });
}

function showSettings() {
  const wasPlaying = engine.status === 'playing';
  if (wasPlaying) engine.status = 'paused';

  showOverlay({
    kicker: 'AUDIO & CONTROLS',
    title: 'Settings',
    desc: 'Adjust sound effects and ambient underwater music.',
    extraHtml: `
      <label class="settings-row">
        <span>Mechanical Sound Effects</span>
        <input type="checkbox" id="chk-sfx" ${engine.sfx.sfxEnabled ? 'checked' : ''} />
      </label>
      <label class="settings-row">
        <span>Ambient Underwater Music</span>
        <input type="checkbox" id="chk-music" ${engine.sfx.musicEnabled ? 'checked' : ''} />
      </label>
    `,
    buttonText: wasPlaying ? 'Resume' : 'Back',
    onAction: () => {
      if (wasPlaying) engine.start();
      else showMainMenu();
    },
  });

  document.getElementById('chk-sfx').onchange = (e) => engine.sfx.setSfxEnabled(e.target.checked);
  document.getElementById('chk-music').onchange = (e) => engine.sfx.setMusicEnabled(e.target.checked);
}

engine = new GameEngine(canvas, {
  onUpdate({ level, totalLevels, score, time, chain }) {
    hudLevel.textContent = `${level} / ${totalLevels}`;
    hudScore.textContent = String(score);
    hudTime.textContent = `${time.toFixed(1)}s`;
    hudChain.textContent = chain;
  },
  onPause(paused) {
    if (paused) {
      showOverlay({
        kicker: 'SHIFT PAUSED',
        title: 'Game Paused',
        desc: `Level ${engine.levelIndex + 1}: ${LEVELS[engine.levelIndex].name}`,
        buttonText: 'Resume',
        onAction: () => engine.togglePause(),
        secondaryText: 'Main Menu',
        onSecondary: showMainMenu,
      });
    } else {
      overlay.classList.add('hidden');
    }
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
      secondaryText: 'Level Select',
      onSecondary: showLevelSelect,
    });
  },
  onGameOver(title, desc) {
    engine.sfx.playAlert();
    showOverlay({
      kicker: 'HARBOR INCIDENT',
      title,
      desc,
      buttonText: 'Retry Level',
      onAction: () => {
        engine.loadLevel(engine.levelIndex);
        engine.start();
      },
      secondaryText: 'Main Menu',
      onSecondary: showMainMenu,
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
      secondaryText: 'Level Select',
      onSecondary: showLevelSelect,
    });
  },
});

btnReset.onclick = () => {
  overlay.classList.add('hidden');
  engine.loadLevel(engine.levelIndex);
  engine.start();
};

btnPause.onclick = () => engine.togglePause();
btnLevels.onclick = showLevelSelect;
btnSettings.onclick = showSettings;

showMainMenu();
