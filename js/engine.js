import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PLAYER_SPEED,
  CAPSTAN_INTERACT_RADIUS,
  WIND_SPEED,
  WATER_DRAG,
  MIN_CHAIN_LENGTH,
} from './constants.js';
import { Player, Capstan, Barge, CoralObstacle, TargetZone } from './entities.js';
import { LEVELS } from './levels.js';
import { Renderer } from './renderer.js';

export class GameEngine {
  constructor(canvas, hudCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderer = new Renderer(this.ctx);
    this.hud = hudCallbacks;

    this.keys = new Set();
    this.levelIndex = 0;
    this.score = 0;
    this.elapsedTime = 0;
    this.status = 'menu'; // 'menu' | 'playing' | 'level_complete' | 'game_over' | 'victory'
    this.rafId = null;
    this.lastTimestamp = 0;

    this.state = null;
    this.bindInput();
    this.loadLevel(0);
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
      this.keys.add(key);

      if (key === 'r' && this.status === 'playing') {
        this.loadLevel(this.levelIndex);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
  }

  loadLevel(index) {
    const level = LEVELS[index];
    this.levelIndex = index;
    this.elapsedTime = 0;

    this.state = {
      name: level.name,
      parTime: level.parTime,
      dockBounds: { ...level.dockBounds },
      player: new Player(level.playerStart.x, level.playerStart.y),
      capstans: level.capstans.map((c) => new Capstan(c)),
      barges: level.barges.map((b) => new Barge(b)),
      targets: level.targets.map((t) => new TargetZone(t)),
      corals: level.corals.map((o) => new CoralObstacle(o)),
    };

    this.syncHud('Idle');
  }

  start() {
    this.status = 'playing';
    this.lastTimestamp = performance.now();
    if (!this.rafId) {
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = timestamp;

    if (this.status === 'playing') {
      this.update(dt);
    }

    this.renderer.render(this.state, dt);
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  update(dt) {
    this.elapsedTime += dt;
    const { player, dockBounds, capstans, barges, corals, targets } = this.state;

    // Player movement
    let dx = 0;
    let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      player.x += (dx / len) * PLAYER_SPEED * dt;
      player.y += (dy / len) * PLAYER_SPEED * dt;
    }

    // Clamp player to dock bounds
    player.x = Math.max(
      dockBounds.x + player.radius,
      Math.min(dockBounds.x + dockBounds.width - player.radius, player.x)
    );
    player.y = Math.max(
      dockBounds.y + player.radius,
      Math.min(dockBounds.y + dockBounds.height - player.radius, player.y)
    );

    // Capstan interaction
    const isWindingInput = this.keys.has(' ') || this.keys.has('e');
    let chainStatus = 'Idle';

    for (const capstan of capstans) {
      const dist = Math.hypot(player.x - capstan.x, player.y - capstan.y);
      capstan.isWinding = isWindingInput && dist <= CAPSTAN_INTERACT_RADIUS;

      if (capstan.isWinding) {
        capstan.angle += dt * 4.2;
        chainStatus = `Winding ${capstan.id.toUpperCase()}`;
        const barge = barges.find((b) => b.id === capstan.bargeId);
        if (barge && !barge.docked) {
          const toCapX = capstan.x - barge.x;
          const toCapY = capstan.y - barge.y;
          const chainLen = Math.hypot(toCapX, toCapY);
          if (chainLen > MIN_CHAIN_LENGTH) {
            barge.vx += (toCapX / chainLen) * WIND_SPEED * dt * 3.2;
            barge.vy += (toCapY / chainLen) * WIND_SPEED * dt * 3.2;
          }
        }
      }
    }

    // Barge physics & collisions
    for (const barge of barges) {
      barge.vx *= WATER_DRAG;
      barge.vy *= WATER_DRAG;
      barge.x += barge.vx * dt;
      barge.y += barge.vy * dt;

      // Keep barges within water area
      barge.x = Math.max(barge.width / 2, Math.min(CANVAS_WIDTH - barge.width / 2, barge.x));
      barge.y = Math.max(
        dockBounds.y + dockBounds.height + barge.height / 2,
        Math.min(CANVAS_HEIGHT - barge.height / 2, barge.y)
      );

      // Coral collision
      const bargeRadius = Math.min(barge.width, barge.height) * 0.45;
      for (const coral of corals) {
        const dist = Math.hypot(barge.x - coral.x, barge.y - coral.y);
        if (dist < bargeRadius + coral.radius) {
          barge.damaged = true;
          this.status = 'game_over';
          this.hud.onGameOver('Reef Collision!', 'A barge struck the coral reef. Reset and chart a cleaner line.');
          return;
        }
      }

      // Target zone check
      const target = targets.find((t) => t.bargeId === barge.id);
      if (target) {
        const dist = Math.hypot(barge.x - target.x, barge.y - target.y);
        barge.docked = dist <= target.radius * 0.65;
      }
    }

    // Check level completion
    if (barges.every((b) => b.docked)) {
      const timeBonus = Math.max(0, Math.round((this.state.parTime - this.elapsedTime) * 25));
      this.score += 200 + timeBonus;

      if (this.levelIndex + 1 < LEVELS.length) {
        this.status = 'level_complete';
        this.hud.onLevelComplete(this.levelIndex + 1, this.score);
      } else {
        this.status = 'victory';
        this.hud.onVictory(this.score);
      }
    }

    this.syncHud(chainStatus);
  }

  syncHud(chainStatus) {
    this.hud.onUpdate({
      level: this.levelIndex + 1,
      totalLevels: LEVELS.length,
      score: this.score,
      time: this.elapsedTime,
      chain: chainStatus,
    });
  }
}
