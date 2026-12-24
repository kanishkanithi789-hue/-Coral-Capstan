import { CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './constants.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.wavePhase = 0;

    // Animated rising bubbles
    this.bubbles = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 73) % (CANVAS_WIDTH - 40)) + 20,
      y: ((i * 47) % CANVAS_HEIGHT),
      r: 1.5 + (i % 4) * 1.1,
      speed: 18 + (i % 5) * 9,
      wobble: i * 0.7,
    }));

    // Drifting bioluminescent plankton motes
    this.motes = Array.from({ length: 22 }, (_, i) => ({
      x: ((i * 97) % CANVAS_WIDTH),
      y: ((i * 61) % (CANVAS_HEIGHT - 100)) + 90,
      r: 1 + (i % 3) * 0.6,
      phase: i * 1.3,
    }));

    // Decorative swaying sea plants along the seabed
    this.seaPlants = [
      { x: 48, h: 68, blades: 3 },
      { x: 115, h: 52, blades: 2 },
      { x: 210, h: 60, blades: 3 },
      { x: 335, h: 48, blades: 2 },
      { x: 470, h: 64, blades: 3 },
      { x: 605, h: 54, blades: 2 },
      { x: 725, h: 72, blades: 3 },
    ];
  }

  render(state, dt, uiState = {}) {
    this.wavePhase += dt * 1.8;
    const { ctx } = this;

    this.drawOceanBackground(ctx);
    this.drawLightRays(ctx);
    this.drawCurrentZones(ctx, state);
    this.drawCurrentArrows(ctx, state.current);
    this.drawSeabedAndRocks(ctx);
    this.drawSeaPlants(ctx);
    this.drawBubblesAndMotes(ctx, dt);
    this.drawCoralPlatform(ctx, state.dockBounds);
    this.drawUnstableTiles(ctx, state.unstableTiles);
    this.drawTargetZones(ctx, state.targets, uiState);
    this.drawChains(ctx, state.capstans, state.barges, state.targets, uiState);
    this.drawCoralObstacles(ctx, state.corals);
    this.drawCalcifyingBarriers(ctx, state.barriers);
    this.drawBarges(ctx, state.barges);
    this.drawCapstans(ctx, state.capstans, uiState);
    this.drawPlayer(ctx, state.player);
    this.drawTutorialAndProgress(ctx, state);
    this.drawHazardHud(ctx, state);
    this.drawFeedbackToast(ctx, uiState.feedback);
    this.drawControlHints(ctx, state.player);
  }

  drawOceanBackground(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    grad.addColorStop(0, COLORS.waterTop);
    grad.addColorStop(0.45, COLORS.waterMid);
    grad.addColorStop(1, COLORS.waterDeep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle caustic water lines
    ctx.strokeStyle = 'rgba(100, 255, 218, 0.05)';
    ctx.lineWidth = 1.5;
    for (let y = 125; y < CANVAS_HEIGHT - 30; y += 52) {
      ctx.beginPath();
      for (let x = 0; x <= CANVAS_WIDTH; x += 24) {
        const offset = Math.sin(x * 0.022 + this.wavePhase + y * 0.04) * 4;
        if (x === 0) ctx.moveTo(x, y + offset);
        else ctx.lineTo(x, y + offset);
      }
      ctx.stroke();
    }
  }

  drawCurrentZones(ctx, state) {
    if (!state.currentZones || state.currentZones.length === 0) return;
    for (const z of state.currentZones) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 242, 209, 0.06)';
      ctx.strokeStyle = 'rgba(56, 242, 209, 0.25)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(z.x, z.y, z.width, z.height, 10);
      ctx.fill();
      ctx.stroke();

      if (z.label) {
        ctx.fillStyle = 'rgba(147, 196, 207, 0.75)';
        ctx.font = '600 10px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(z.label.toUpperCase(), z.x + 10, z.y + 16);
      }
      ctx.restore();
    }

    if (state.cyclePeriod > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 209, 102, 0.85)';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`CURRENT CYCLE: ${state.cyclePeriod}s`, CANVAS_WIDTH - 24, 126);
      ctx.restore();
    }
  }

  drawCurrentArrows(ctx, current) {
    if (!current || (current.vx === 0 && current.vy === 0)) return;
    const speed = Math.hypot(current.vx, current.vy);
    const angle = Math.atan2(current.vy, current.vx);
    const shift = (this.wavePhase * (18 + speed * 0.6)) % 120;

    ctx.save();
    ctx.strokeStyle = `rgba(100, 255, 218, ${Math.min(0.45, 0.15 + speed * 0.008).toFixed(2)})`;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';

    for (let y = 155; y < CANVAS_HEIGHT - 60; y += 90) {
      for (let x = 90; x < CANVAS_WIDTH - 60; x += 150) {
        const ax = x + Math.cos(angle) * shift;
        const ay = y + Math.sin(angle) * shift;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.lineTo(5, -5);
        ctx.moveTo(12, 0);
        ctx.lineTo(5, 5);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  drawLightRays(ctx) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const baseX = 110 + i * 195 + Math.sin(this.wavePhase * 0.4 + i) * 18;
      const grad = ctx.createLinearGradient(baseX, 0, baseX + 60, CANVAS_HEIGHT);
      grad.addColorStop(0, COLORS.lightRay);
      grad.addColorStop(1, 'rgba(86, 227, 235, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(baseX - 25, 0);
      ctx.lineTo(baseX + 35, 0);
      ctx.lineTo(baseX + 130, CANVAS_HEIGHT);
      ctx.lineTo(baseX - 10, CANVAS_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawSeabedAndRocks(ctx) {
    ctx.save();
    ctx.fillStyle = COLORS.rockDark;
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_HEIGHT);
    ctx.lineTo(0, CANVAS_HEIGHT - 26);
    ctx.quadraticCurveTo(160, CANVAS_HEIGHT - 42, 320, CANVAS_HEIGHT - 24);
    ctx.quadraticCurveTo(520, CANVAS_HEIGHT - 8, 680, CANVAS_HEIGHT - 32);
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT - 22);
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Foreground underwater rocks
    const rocks = [
      { x: 65, y: CANVAS_HEIGHT - 14, rx: 38, ry: 18 },
      { x: 255, y: CANVAS_HEIGHT - 10, rx: 30, ry: 14 },
      { x: 540, y: CANVAS_HEIGHT - 12, rx: 44, ry: 19 },
      { x: 745, y: CANVAS_HEIGHT - 14, rx: 36, ry: 16 },
    ];
    ctx.fillStyle = COLORS.rockLight;
    for (const r of rocks) {
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  drawSeaPlants(ctx) {
    ctx.save();
    for (const plant of this.seaPlants) {
      for (let b = 0; b < plant.blades; b++) {
        const bx = plant.x + (b - 1) * 9;
        const sway = Math.sin(this.wavePhase * 1.1 + bx * 0.05 + b) * 10;
        const topY = CANVAS_HEIGHT - 18 - plant.h + b * 8;

        ctx.strokeStyle = COLORS.seaPlant;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, CANVAS_HEIGHT - 14);
        ctx.quadraticCurveTo(bx + sway * 0.5, CANVAS_HEIGHT - 14 - plant.h * 0.5, bx + sway, topY);
        ctx.stroke();

        // Bioluminescent tip
        ctx.fillStyle = COLORS.seaPlantTip;
        ctx.beginPath();
        ctx.arc(bx + sway, topY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawBubblesAndMotes(ctx, dt) {
    ctx.save();
    for (const b of this.bubbles) {
      b.y -= b.speed * dt;
      if (b.y < -10) {
        b.y = CANVAS_HEIGHT + 10;
      }
      const bx = b.x + Math.sin(this.wavePhase + b.wobble) * 5;
      ctx.strokeStyle = 'rgba(173, 245, 255, 0.35)';
      ctx.fillStyle = 'rgba(173, 245, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const m of this.motes) {
      const pulse = 0.35 + 0.45 * Math.sin(this.wavePhase * 1.5 + m.phase);
      ctx.fillStyle = `rgba(100, 255, 218, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(m.x + Math.cos(this.wavePhase * 0.5 + m.phase) * 6, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawCoralPlatform(ctx, d) {
    ctx.save();
    ctx.shadowColor = COLORS.dockGlow;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.dockWood;
    ctx.beginPath();
    ctx.roundRect(d.x, d.y, d.width, d.height, 10);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = COLORS.dockPlank;
    ctx.lineWidth = 2;
    for (let px = d.x + 32; px < d.x + d.width; px += 32) {
      ctx.beginPath();
      ctx.moveTo(px, d.y + 4);
      ctx.lineTo(px, d.y + d.height - 4);
      ctx.stroke();
    }

    // Glowing reef trim along platform edge
    ctx.strokeStyle = COLORS.coralAlt;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(d.x, d.y, d.width, d.height, 10);
    ctx.stroke();
    ctx.restore();
  }

  drawUnstableTiles(ctx, tiles = []) {
    for (const t of tiles) {
      ctx.save();
      if (t.state === 'collapsed') {
        // Dark unusable gap
        ctx.fillStyle = '#03111c';
        ctx.fillRect(t.x, t.y, t.width, t.height);
        ctx.strokeStyle = 'rgba(255, 94, 126, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(t.x + 1, t.y + 1, t.width - 2, t.height - 2);
      } else {
        const isCrumbling = t.state === 'crumbling';
        const shakeX = isCrumbling ? Math.sin(this.wavePhase * 18) * 2 : 0;
        ctx.fillStyle = isCrumbling ? 'rgba(255, 94, 126, 0.35)' : 'rgba(255, 209, 102, 0.14)';
        ctx.strokeStyle = isCrumbling ? '#ff5e7e' : 'rgba(255, 209, 102, 0.55)';
        ctx.lineWidth = 2;
        ctx.fillRect(t.x + shakeX, t.y, t.width, t.height);
        ctx.strokeRect(t.x + shakeX, t.y, t.width, t.height);

        // Crack lines
        ctx.beginPath();
        ctx.moveTo(t.x + shakeX + 10, t.y + 14);
        ctx.lineTo(t.x + shakeX + t.width * 0.55, t.y + t.height * 0.5);
        ctx.lineTo(t.x + shakeX + t.width - 12, t.y + t.height - 16);
        ctx.stroke();

        if (isCrumbling) {
          ctx.fillStyle = '#ffd166';
          ctx.font = '700 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${t.timer.toFixed(1)}s`, t.x + t.width / 2, t.y + t.height / 2 + 5);
        }
      }
      ctx.restore();
    }
  }

  drawTargetZones(ctx, targets, uiState = {}) {
    targets.forEach((target, idx) => {
      const isHovered = uiState.hoveredTargetIndex === idx;
      const pulse = 1 + Math.sin(this.wavePhase * 2) * 0.06;
      ctx.save();
      ctx.shadowColor = COLORS.coralAltGlow;
      ctx.shadowBlur = isHovered ? 22 : 14;
      ctx.fillStyle = isHovered ? 'rgba(56, 242, 209, 0.28)' : COLORS.targetZone;
      ctx.strokeStyle = COLORS.targetBorder;
      ctx.lineWidth = isHovered ? 3 : 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Anchor point center ring
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(target.x, target.y, 5, 0, Math.PI * 2);
      ctx.stroke();

      if (target.isDestination || target.bargeId) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = COLORS.coralAlt;
        ctx.font = '700 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DESTINATION', target.x, target.y + target.radius + 14);
      }
      ctx.restore();
    });
  }

  drawChainLinks(ctx, x1, y1, x2, y2, color, isWinding) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;

    const angle = Math.atan2(dy, dx);
    const linkSpacing = 12;
    const offset = isWinding ? (this.wavePhase * 22) % linkSpacing : 0;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    for (let d = offset; d < dist; d += linkSpacing) {
      const lx = x1 + (dx / dist) * d;
      const ly = y1 + (dy / dist) * d;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  drawChains(ctx, capstans, barges, targets = [], uiState = {}) {
    // Preview line from selected capstan to mouse cursor
    if (uiState.selectedCapstanId && uiState.mouse) {
      const sel = capstans.find((c) => c.id === uiState.selectedCapstanId);
      if (sel) {
        const dist = Math.hypot(uiState.mouse.x - sel.x, uiState.mouse.y - sel.y);
        ctx.save();
        ctx.strokeStyle = dist > sel.maxChain ? 'rgba(255, 94, 126, 0.5)' : 'rgba(56, 242, 209, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(sel.x, sel.y);
        ctx.lineTo(uiState.mouse.x, uiState.mouse.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const capstan of capstans) {
      const barge = barges.find((b) => b.id === capstan.bargeId);
      if (barge) {
        this.drawChainLinks(
          ctx,
          capstan.x,
          capstan.y,
          barge.x,
          barge.y,
          capstan.isWinding ? COLORS.capstanActive : COLORS.chain,
          capstan.isWinding
        );
      }

      if (capstan.connectedTargetIndex !== null && targets[capstan.connectedTargetIndex]) {
        const target = targets[capstan.connectedTargetIndex];
        this.drawChainLinks(ctx, capstan.x, capstan.y, target.x, target.y, '#ffd166', capstan.isWinding);
      }
    }
  }

  drawHazardHud(ctx, state) {
    const hasBarriers = state.barriers && state.barriers.length > 0;
    const hasTiles = state.unstableTiles && state.unstableTiles.length > 0;
    const hasCycle = state.cyclePeriod > 0;
    if (!hasBarriers && !hasTiles && !hasCycle) return;

    ctx.save();
    ctx.fillStyle = 'rgba(5, 20, 30, 0.72)';
    ctx.beginPath();
    ctx.roundRect(CANVAS_WIDTH - 214, 108, 200, 54, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#ffd166';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ACTIVE HAZARDS', CANVAS_WIDTH - 202, 124);

    ctx.fillStyle = '#eef9fb';
    ctx.font = '500 10px system-ui, sans-serif';
    const items = [];
    if (hasCycle) items.push(`Currents (${state.cyclePeriod}s)`);
    if (hasBarriers) items.push('Tide Barriers');
    if (hasTiles) items.push('Unstable Tiles');
    ctx.fillText(items.join(' • '), CANVAS_WIDTH - 202, 142);
    ctx.restore();
  }

  drawFeedbackToast(ctx, feedback) {
    if (!feedback || feedback.timer <= 0 || !feedback.text) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, feedback.timer);
    ctx.fillStyle = 'rgba(5, 20, 30, 0.85)';
    ctx.strokeStyle = feedback.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(CANVAS_WIDTH / 2 - 150, 112, 300, 28, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = feedback.color;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(feedback.text, CANVAS_WIDTH / 2, 130);
    ctx.restore();
  }

  drawCalcifyingBarriers(ctx, barriers = []) {
    for (const b of barriers) {
      ctx.save();
      if (b.state === 'warning') {
        const pulse = 0.4 + 0.4 * Math.sin(this.wavePhase * 6);
        ctx.strokeStyle = `rgba(255, 209, 102, ${pulse.toFixed(2)})`;
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x, b.y, b.width, b.height);
        ctx.fillStyle = '#ffd166';
        ctx.font = '700 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TIDE BARRIER FORMING', b.x + b.width / 2, b.y - 6);
      } else if (b.growth > 0.02) {
        const h = b.height * b.growth;
        const y = b.y + (b.height - h) / 2;
        ctx.shadowColor = 'rgba(255, 94, 126, 0.5)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ff5e7e';
        ctx.strokeStyle = '#ffd1dc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(b.x, y, b.width, h, 6);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawCoralObstacles(ctx, corals) {
    for (const coral of corals) {
      ctx.save();
      ctx.shadowColor = COLORS.coralGlow;
      ctx.shadowBlur = 18;
      ctx.fillStyle = COLORS.coralDark;
      ctx.beginPath();
      ctx.arc(coral.x, coral.y, coral.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 8;
      ctx.fillStyle = COLORS.coral;
      ctx.beginPath();
      ctx.arc(coral.x - 3, coral.y - 3, coral.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // Bioluminescent polyps
      ctx.fillStyle = '#ffd1dc';
      ctx.beginPath();
      ctx.arc(coral.x - coral.radius * 0.25, coral.y - coral.radius * 0.25, 3, 0, Math.PI * 2);
      ctx.arc(coral.x + coral.radius * 0.2, coral.y + coral.radius * 0.15, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawBarges(ctx, barges) {
    for (const barge of barges) {
      ctx.save();
      ctx.translate(barge.x, barge.y);
      ctx.shadowColor = barge.docked ? COLORS.coralAltGlow : 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 12;

      ctx.fillStyle = barge.damaged ? '#ff5e7e' : barge.docked ? '#38f2d1' : COLORS.barge;
      ctx.strokeStyle = COLORS.bargeTrim;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-barge.width / 2, -barge.height / 2, barge.width, barge.height, 8);
      ctx.fill();
      ctx.stroke();

      // Heavy cargo deck detail
      ctx.shadowBlur = 0;
      ctx.fillStyle = COLORS.bargeTrim;
      ctx.fillRect(-barge.width * 0.28, -barge.height * 0.25, barge.width * 0.56, barge.height * 0.5);
      ctx.restore();
    }
  }

  drawCapstans(ctx, capstans, uiState = {}) {
    for (const capstan of capstans) {
      const isHovered = uiState.hoveredCapstanId === capstan.id;
      const isSelected = uiState.selectedCapstanId === capstan.id;
      const isNearby = uiState.nearbyCapstanId === capstan.id;

      ctx.save();
      ctx.translate(capstan.x, capstan.y);

      // Interaction / selection ring
      if (isHovered || isSelected || isNearby) {
        ctx.strokeStyle = isNearby ? COLORS.coralAlt : 'rgba(255, 209, 102, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, capstan.radius + 8 + Math.sin(this.wavePhase * 3) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.rotate(capstan.angle);
      ctx.shadowColor = capstan.isWinding ? COLORS.coralAltGlow : 'rgba(255, 209, 102, 0.35)';
      ctx.shadowBlur = capstan.isWinding ? 16 : 8;

      // Ratchet gear teeth
      ctx.fillStyle = '#0b1d2b';
      for (let t = 0; t < 8; t++) {
        const ta = (t * Math.PI) / 4;
        ctx.save();
        ctx.rotate(ta);
        ctx.fillRect(capstan.radius - 2, -2.5, 5, 5);
        ctx.restore();
      }

      ctx.fillStyle = capstan.isOverloaded
        ? '#ff5e7e'
        : capstan.isWinding
          ? COLORS.capstanActive
          : capstan.connectedTargetIndex !== null || isNearby
            ? COLORS.capstan
            : '#8a9ba8';
      ctx.beginPath();
      ctx.arc(0, 0, capstan.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#0b1d2b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-capstan.radius - 4, 0);
      ctx.lineTo(capstan.radius + 4, 0);
      ctx.moveTo(0, -capstan.radius - 4);
      ctx.lineTo(0, capstan.radius + 4);
      ctx.stroke();
      ctx.restore();

      // Tension gauge arc & ratchet click spark
      if (capstan.tension > 0) {
        ctx.save();
        ctx.strokeStyle = capstan.tension > 0.85 ? '#ff5e7e' : COLORS.coralAlt;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(
          capstan.x,
          capstan.y,
          capstan.radius + 5,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * capstan.tension
        );
        ctx.stroke();
        ctx.restore();
      }

      if (capstan.ratchetClickTimer > 0) {
        ctx.save();
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.arc(capstan.x + capstan.radius + 4, capstan.y - 4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (isNearby || capstan.isOverloaded) {
        ctx.save();
        ctx.fillStyle = capstan.isOverloaded ? '#ff5e7e' : '#eef9fb';
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        const label = capstan.isOverloaded
          ? 'OVERLOADED!'
          : capstan.isWinding
            ? 'WINDING'
            : '[SPACE / E] Wind';
        ctx.fillText(label, capstan.x, capstan.y - 26);
        ctx.restore();
      }
    }
  }

  drawPlayer(ctx, p) {
    const bob = p.isMoving ? Math.sin(p.animTime) * 2.5 : Math.sin(p.animTime) * 1.2;
    const stride = p.isMoving ? Math.sin(p.animTime) * 5 : 0;

    ctx.save();
    ctx.translate(p.x, p.y + bob);
    if (p.isFalling) {
      const scale = Math.max(0.15, p.fallTimer / 0.75);
      ctx.scale(scale, scale);
      ctx.rotate((1 - scale) * 8);
    }

    // Walking / idle feet
    ctx.fillStyle = '#e09f3e';
    ctx.beginPath();
    ctx.arc(-5 + stride, p.radius - 1, 4, 0, Math.PI * 2);
    ctx.arc(5 - stride, p.radius - 1, 4, 0, Math.PI * 2);
    ctx.fill();

    // Diver / harbor pilot body
    ctx.shadowColor = 'rgba(255, 209, 102, 0.45)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.player;
    ctx.strokeStyle = '#0b1d2b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Visor facing direction
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#38f2d1';
    ctx.beginPath();
    ctx.arc(p.facing * 4, -2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawTutorialAndProgress(ctx, state) {
    // Progress indicator toward destination
    const dest = state.targets.find((t) => t.bargeId);
    const barge = dest ? state.barges.find((b) => b.id === dest.bargeId) : null;
    if (dest && barge) {
      const dist = Math.hypot(barge.x - dest.x, barge.y - dest.y);
      const progress = Math.max(0, Math.min(1, 1 - dist / 320));

      ctx.save();
      ctx.fillStyle = 'rgba(5, 20, 30, 0.72)';
      ctx.beginPath();
      ctx.roundRect(CANVAS_WIDTH - 214, CANVAS_HEIGHT - 34, 200, 24, 6);
      ctx.fill();

      ctx.fillStyle = '#93c4cf';
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Haul Progress: ${Math.round(progress * 100)}%`, CANVAS_WIDTH - 204, CANVAS_HEIGHT - 19);

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(CANVAS_WIDTH - 102, CANVAS_HEIGHT - 25, 78, 6);
      ctx.fillStyle = COLORS.coralAlt;
      ctx.fillRect(CANVAS_WIDTH - 102, CANVAS_HEIGHT - 25, 78 * progress, 6);
      ctx.restore();
    }

    if (!state.tutorialSteps) return;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 20, 30, 0.72)';
    ctx.beginPath();
    ctx.roundRect(14, 112, 278, 68, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 242, 209, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#eef9fb';
    ctx.font = '500 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    state.tutorialSteps.forEach((step, i) => {
      ctx.fillText(step, 24, 131 + i * 18);
    });
    ctx.restore();
  }

  drawControlHints(ctx, player) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 20, 30, 0.65)';
    ctx.beginPath();
    ctx.roundRect(14, CANVAS_HEIGHT - 32, 520, 22, 6);
    ctx.fill();

    ctx.fillStyle = '#93c4cf';
    ctx.font = '500 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const hint = player.activeCapstan
      ? 'Near Capstan: Hold [Space] or [E] (or Click & Hold) to wind chain  |  [R] Reset'
      : 'Move: [WASD] / [Arrows]  |  Select: [Click] Capstan  |  Wind: [Space] / [E]  |  [R] Reset';
    ctx.fillText(hint, 24, CANVAS_HEIGHT - 17);
    ctx.restore();
  }
}
