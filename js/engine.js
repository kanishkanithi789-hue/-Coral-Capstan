import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PLAYER_SPEED,
  CAPSTAN_INTERACT_RADIUS,
  WIND_SPEED,
  WATER_DRAG,
  MIN_CHAIN_LENGTH,
} from './constants.js';
import { Player, Capstan, Barge, CoralObstacle, TargetZone, CalcifyingBarrier, UnstableTile } from './entities.js';
import { LEVELS } from './levels.js';
import { Renderer } from './renderer.js';
import { SoundEffects } from './audio.js';

export class GameEngine {
  constructor(canvas, hudCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderer = new Renderer(this.ctx);
    this.sfx = new SoundEffects();
    this.hud = hudCallbacks;

    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, rightDown: false, hoveredCapstanId: null, hoveredTargetIndex: -1 };
    this.selectedCapstanId = null;
    this.feedback = { text: '', color: '#38f2d1', timer: 0 };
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

  getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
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
      if ((key === 'p' || key === 'escape') && (this.status === 'playing' || this.status === 'paused')) {
        this.togglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const pos = this.getCanvasCoords(e);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      if (!this.state) return;

      this.mouse.hoveredCapstanId = null;
      for (const c of this.state.capstans) {
        if (Math.hypot(pos.x - c.x, pos.y - c.y) <= c.radius + 10) {
          this.mouse.hoveredCapstanId = c.id;
          break;
        }
      }

      this.mouse.hoveredTargetIndex = this.state.targets.findIndex(
        (t) => Math.hypot(pos.x - t.x, pos.y - t.y) <= t.radius
      );
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('mousedown', (e) => {
      const pos = this.getCanvasCoords(e);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      if (e.button === 2) {
        this.mouse.rightDown = true;
        return;
      }
      this.mouse.down = true;
      if (!this.state) return;

      const clickedCapstan = this.state.capstans.find(
        (c) => Math.hypot(pos.x - c.x, pos.y - c.y) <= c.radius + 12
      );
      if (clickedCapstan) {
        const prev = this.selectedCapstanId
          ? this.state.capstans.find((c) => c.id === this.selectedCapstanId)
          : null;

        if (prev && prev.id !== clickedCapstan.id && prev.connectedTargetIndex !== null) {
          // Transfer chain connection to the clicked capstan
          clickedCapstan.connectedTargetIndex = prev.connectedTargetIndex;
          prev.connectedTargetIndex = null;
          this.selectedCapstanId = clickedCapstan.id;
          this.sfx.playConnect();
          this.setFeedback(`Chain Transferred to ${clickedCapstan.id.toUpperCase()}`, '#38f2d1');
        } else if (this.selectedCapstanId === clickedCapstan.id && clickedCapstan.connectedTargetIndex !== null) {
          clickedCapstan.connectedTargetIndex = null;
          this.setFeedback('Chain Disconnected', '#ffd166');
        } else {
          this.selectedCapstanId = clickedCapstan.id;
        }
        return;
      }

      // Check if clicking an anchor point (target zone) to connect/disconnect
      const clickedTargetIdx = this.state.targets.findIndex(
        (t) => Math.hypot(pos.x - t.x, pos.y - t.y) <= t.radius
      );
      if (clickedTargetIdx !== -1) {
        if (!this.selectedCapstanId) {
          this.setFeedback('Select a Capstan node first!', '#ff5e7e');
          return;
        }
        const capstan = this.state.capstans.find((c) => c.id === this.selectedCapstanId);
        const target = this.state.targets[clickedTargetIdx];
        if (capstan && target) {
          if (capstan.connectedTargetIndex === clickedTargetIdx) {
            capstan.connectedTargetIndex = null;
            this.setFeedback('Chain Disconnected', '#ffd166');
          } else {
            const dist = Math.hypot(target.x - capstan.x, target.y - capstan.y);
            if (dist > capstan.maxChain) {
              this.setFeedback('Too Far! Max Chain Length Exceeded', '#ff5e7e');
            } else {
              capstan.connectedTargetIndex = clickedTargetIdx;
              this.sfx.playConnect();
              this.setFeedback(`Chain Connected (${Math.round(dist)}m)`, '#38f2d1');
            }
          }
        }
      }
    });

    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
      this.mouse.rightDown = false;
    });
  }

  setFeedback(text, color = '#38f2d1') {
    this.feedback = { text, color, timer: 2.2 };
  }

  loadLevel(index) {
    const level = LEVELS[index];
    this.levelIndex = index;
    this.elapsedTime = 0;

    this.state = {
      name: level.name,
      parTime: level.parTime,
      current: level.current || { vx: 0, vy: 0 },
      cyclePeriod: level.cyclePeriod || 0,
      currentZones: level.currentZones || [],
      tutorialSteps: level.tutorialSteps || null,
      dockBounds: { ...level.dockBounds },
      player: new Player(level.playerStart.x, level.playerStart.y),
      capstans: level.capstans.map((c) => new Capstan(c)),
      barges: level.barges.map((b) => new Barge(b)),
      targets: level.targets.map((t) => new TargetZone(t)),
      corals: level.corals.map((o) => new CoralObstacle(o)),
      barriers: (level.barriers || []).map((b) => new CalcifyingBarrier(b)),
      unstableTiles: (level.unstableTiles || []).map((u) => new UnstableTile(u)),
    };

    this.syncHud('Idle');
  }

  start() {
    this.status = 'playing';
    this.sfx.startAmbientMusic();
    this.lastTimestamp = performance.now();
    if (!this.rafId) {
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  togglePause() {
    if (this.status === 'playing') {
      this.status = 'paused';
      if (this.hud.onPause) this.hud.onPause(true);
    } else if (this.status === 'paused') {
      this.status = 'playing';
      if (this.hud.onPause) this.hud.onPause(false);
    }
  }

  loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = timestamp;

    if (this.status === 'playing') {
      this.update(dt);
    }

    this.renderer.render(this.state, dt, {
      hoveredCapstanId: this.mouse.hoveredCapstanId,
      hoveredTargetIndex: this.mouse.hoveredTargetIndex,
      selectedCapstanId: this.selectedCapstanId,
      nearbyCapstanId: this.state?.player?.activeCapstan || null,
      mouse: this.mouse,
      feedback: this.feedback,
    });
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  getCurrentAt(x, y) {
    const base = this.state.current || { vx: 0, vy: 0 };
    const cycle = this.state.cyclePeriod
      ? Math.cos((this.elapsedTime / this.state.cyclePeriod) * Math.PI * 2)
      : 1;
    let vx = base.vx * cycle;
    let vy = base.vy * cycle;

    for (const z of this.state.currentZones) {
      if (x >= z.x && x <= z.x + z.width && y >= z.y && y <= z.y + z.height) {
        vx += z.vx * cycle;
        vy += z.vy * cycle;
      }
    }
    return { vx, vy, cycle };
  }

  update(dt) {
    this.elapsedTime += dt;
    if (this.feedback.timer > 0) {
      this.feedback.timer = Math.max(0, this.feedback.timer - dt);
    }
    const { player, dockBounds, capstans, barges, corals, targets, barriers, unstableTiles } = this.state;

    // Update unstable reef floor tiles
    for (const tile of unstableTiles) {
      const inside =
        player.x >= tile.x &&
        player.x <= tile.x + tile.width &&
        player.y >= tile.y &&
        player.y <= tile.y + tile.height;

      if (tile.state === 'intact' && inside) {
        tile.state = 'crumbling';
      } else if (tile.state === 'crumbling') {
        tile.timer -= dt;
        if (tile.timer <= 0) {
          tile.timer = 0;
          tile.state = 'collapsed';
          this.setFeedback('Reef Tile Collapsed!', '#ff5e7e');
        }
      } else if (tile.state === 'collapsed') {
        tile.fallOffset = Math.min(40, tile.fallOffset + dt * 120);
      }
    }

    // Update calcifying tide barriers
    for (const barrier of barriers) {
      const t = (this.elapsedTime + barrier.phase) % barrier.period;
      const warnStart = barrier.period - barrier.activeDuration - 1.5;
      const activeStart = barrier.period - barrier.activeDuration;
      if (t >= activeStart) {
        barrier.state = 'active';
        barrier.growth = Math.min(1, barrier.growth + dt * 3.5);
      } else if (t >= warnStart) {
        barrier.state = 'warning';
        barrier.growth = Math.max(0, barrier.growth - dt * 2.5);
      } else {
        barrier.state = 'inactive';
        barrier.growth = Math.max(0, barrier.growth - dt * 2.5);
      }
    }

    // Handle player falling animation & respawn
    if (player.isFalling) {
      player.fallTimer -= dt;
      if (player.fallTimer <= 0) {
        player.isFalling = false;
        player.x = player.respawnX;
        player.y = player.respawnY;
        player.vx = 0;
        player.vy = 0;
      }
      return;
    }

    // Smooth 2D player movement with acceleration & deceleration
    let dx = 0;
    let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    const accel = 1100;
    const friction = 0.84;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      player.vx += (dx / len) * accel * dt;
      player.vy += (dy / len) * accel * dt;
      if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
    } else {
      player.vx *= Math.pow(friction, dt * 60);
      player.vy *= Math.pow(friction, dt * 60);
    }

    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER_SPEED) {
      player.vx = (player.vx / speed) * PLAYER_SPEED;
      player.vy = (player.vy / speed) * PLAYER_SPEED;
    }
    if (speed < 4 && dx === 0 && dy === 0) {
      player.vx = 0;
      player.vy = 0;
    }

    player.isMoving = Math.hypot(player.vx, player.vy) > 12;
    player.animTime += dt * (player.isMoving ? 10 : 3);

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Platform collision & movement boundaries
    const minX = dockBounds.x + player.radius;
    const maxX = dockBounds.x + dockBounds.width - player.radius;
    const minY = dockBounds.y + player.radius;
    const maxY = dockBounds.y + dockBounds.height - player.radius;

    if (player.x < minX) { player.x = minX; player.vx = 0; }
    if (player.x > maxX) { player.x = maxX; player.vx = 0; }
    if (player.y < minY) { player.y = minY; player.vy = 0; }
    if (player.y > maxY) { player.y = maxY; player.vy = 0; }

    // Prevent player from walking across collapsed tile gaps & detect falling
    let onCollapsedTile = false;
    for (const tile of unstableTiles) {
      if (tile.state === 'collapsed') {
        const insideCenter =
          player.x >= tile.x &&
          player.x <= tile.x + tile.width &&
          player.y >= tile.y &&
          player.y <= tile.y + tile.height;
        if (insideCenter) {
          onCollapsedTile = true;
          player.isFalling = true;
          player.fallTimer = 0.75;
          this.setFeedback('Fell in Reef Gap! Respawning...', '#ff5e7e');
          break;
        }
        const cx = Math.max(tile.x, Math.min(player.x, tile.x + tile.width));
        const cy = Math.max(tile.y, Math.min(player.y, tile.y + tile.height));
        const dxGap = player.x - cx;
        const dyGap = player.y - cy;
        const distGap = Math.hypot(dxGap, dyGap);
        if (distGap < player.radius) {
          if (player.x < tile.x + tile.width / 2) {
            player.x = tile.x - player.radius;
          } else {
            player.x = tile.x + tile.width + player.radius;
          }
          player.vx = 0;
        }
      }
    }

    // Safe platform detection: update respawn point when on intact platform
    const onUnstable = unstableTiles.some(
      (t) => player.x >= t.x && player.x <= t.x + t.width && player.y >= t.y && player.y <= t.y + t.height
    );
    if (!onCollapsedTile && !onUnstable) {
      player.respawnX = player.x;
      player.respawnY = player.y;
    }

    // Capstan ratchet rotation (CW: Space/E/Left-Click, CCW: Q/Right-Click)
    let chainStatus = 'Idle';
    player.activeCapstan = null;

    for (const capstan of capstans) {
      if (capstan.ratchetClickTimer > 0) {
        capstan.ratchetClickTimer = Math.max(0, capstan.ratchetClickTimer - dt);
      }

      const dist = Math.hypot(player.x - capstan.x, player.y - capstan.y);
      if (dist <= CAPSTAN_INTERACT_RADIUS) {
        player.activeCapstan = capstan.id;
      }

      const inRange = dist <= CAPSTAN_INTERACT_RADIUS;
      const cwInput = this.keys.has(' ') || this.keys.has('e') || (this.mouse.down && this.selectedCapstanId === capstan.id);
      const ccwInput = this.keys.has('q') || (this.mouse.rightDown && this.selectedCapstanId === capstan.id);

      capstan.direction = 0;
      capstan.isWinding = false;

      if (inRange && cwInput && !ccwInput) {
        if (capstan.rotationProgress < capstan.maxRotations) {
          capstan.direction = 1;
          capstan.isWinding = true;
          capstan.angle += dt * 4.2;
          capstan.rotationProgress = Math.min(capstan.maxRotations, capstan.rotationProgress + dt * 1.5);
          capstan.tension = capstan.rotationProgress / capstan.maxRotations;
          chainStatus = `Winding ${capstan.id.toUpperCase()} (${Math.round(capstan.tension * 100)}%)`;

          const barge = barges.find((b) => b.id === capstan.bargeId);
          if (barge && !barge.docked) {
            const toCapX = capstan.x - barge.x;
            const toCapY = capstan.y - barge.y;
            const chainLen = Math.hypot(toCapX, toCapY);
            if (chainLen > MIN_CHAIN_LENGTH) {
              const pullForce = (WIND_SPEED * 4.5) / barge.mass;
              barge.vx += (toCapX / chainLen) * pullForce * dt;
              barge.vy += (toCapY / chainLen) * pullForce * dt;
            }
          }
        } else {
          chainStatus = `${capstan.id.toUpperCase()} Max Tension`;
        }
      } else if (inRange && ccwInput && capstan.rotationProgress > 0) {
        capstan.direction = -1;
        capstan.isWinding = true;
        capstan.angle -= dt * 3.6;
        capstan.rotationProgress = Math.max(0, capstan.rotationProgress - dt * 1.5);
        capstan.tension = capstan.rotationProgress / capstan.maxRotations;
        chainStatus = `Unwinding ${capstan.id.toUpperCase()}`;
      }

      // Overloaded node detection
      capstan.isOverloaded = capstan.tension >= 0.95;
      if (capstan.isOverloaded && capstan.isWinding) {
        chainStatus = `${capstan.id.toUpperCase()} OVERLOADED!`;
      }

      // Trigger ratchet tooth click effect every 45 degrees (PI/4)
      const toothIndex = Math.floor(capstan.angle / (Math.PI / 4));
      if (toothIndex !== capstan.lastToothIndex) {
        capstan.lastToothIndex = toothIndex;
        capstan.ratchetClickTimer = 0.14;
        this.sfx.playRatchetClick(capstan.tension);
      }
    }

    // Barge physics & collisions
    for (const barge of barges) {
      if (!barge.docked) {
        const cur = this.getCurrentAt(barge.x, barge.y);
        barge.vx += (cur.vx / barge.mass) * dt * 2.2;
        barge.vy += (cur.vy / barge.mass) * dt * 2.2;
      }
      const dragFactor = Math.pow(barge.drag || WATER_DRAG, dt * 60);
      barge.vx *= dragFactor;
      barge.vy *= dragFactor;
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

      // Trapped barge failure detection
      const bargeSpeed = Math.hypot(barge.vx, barge.vy);
      const atBoundary =
        barge.x <= barge.width / 2 + 2 ||
        barge.x >= CANVAS_WIDTH - barge.width / 2 - 2 ||
        barge.y >= CANVAS_HEIGHT - barge.height / 2 - 2;
      if (!barge.docked && atBoundary && bargeSpeed < 4) {
        barge.trappedTimer += dt;
        if (barge.trappedTimer >= 5.0) {
          this.status = 'game_over';
          this.hud.onGameOver('Barge Trapped!', 'The barge became permanently trapped against the reef.');
          return;
        }
      } else {
        barge.trappedTimer = 0;
      }

      // Active calcifying barrier collision
      for (const barrier of barriers) {
        if (barrier.state === 'active' && barrier.growth > 0.35) {
          const hitX = Math.abs(barge.x - (barrier.x + barrier.width / 2)) < (barge.width + barrier.width) / 2;
          const hitY = Math.abs(barge.y - (barrier.y + barrier.height / 2)) < (barge.height + barrier.height) / 2;
          if (hitX && hitY) {
            barge.damaged = true;
            this.status = 'game_over';
            this.hud.onGameOver('Barrier Collision!', 'A barge struck a calcifying tide barrier.');
            return;
          }
        }
      }

      // Checkpoint & target zone check
      for (const t of targets) {
        if (t.isCheckpoint && !t.reached) {
          const cDist = Math.hypot(barge.x - t.x, barge.y - t.y);
          if (cDist <= t.radius) {
            t.reached = true;
            this.score += 100;
            this.setFeedback('Checkpoint Reached! +100', '#38f2d1');
          }
        }
      }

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
