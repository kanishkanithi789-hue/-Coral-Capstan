import { CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './constants.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.wavePhase = 0;
  }

  render(state, dt) {
    this.wavePhase += dt * 1.8;
    const { ctx } = this;

    // Water background
    ctx.fillStyle = COLORS.waterDeep;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle water ripples
    ctx.strokeStyle = 'rgba(130, 219, 232, 0.08)';
    ctx.lineWidth = 2;
    for (let y = 130; y < CANVAS_HEIGHT; y += 45) {
      ctx.beginPath();
      for (let x = 0; x <= CANVAS_WIDTH; x += 24) {
        const offset = Math.sin(x * 0.025 + this.wavePhase + y * 0.05) * 4;
        if (x === 0) ctx.moveTo(x, y + offset);
        else ctx.lineTo(x, y + offset);
      }
      ctx.stroke();
    }

    // Harbor dock
    const d = state.dockBounds;
    ctx.fillStyle = COLORS.dockWood;
    ctx.fillRect(d.x, d.y, d.width, d.height);
    ctx.strokeStyle = COLORS.dockPlank;
    ctx.lineWidth = 2;
    for (let px = d.x + 28; px < d.x + d.width; px += 28) {
      ctx.beginPath();
      ctx.moveTo(px, d.y);
      ctx.lineTo(px, d.y + d.height);
      ctx.stroke();
    }

    // Target zones
    for (const target of state.targets) {
      ctx.save();
      ctx.fillStyle = COLORS.targetZone;
      ctx.strokeStyle = COLORS.targetBorder;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Chains connecting capstans to barges
    for (const capstan of state.capstans) {
      const barge = state.barges.find((b) => b.id === capstan.bargeId);
      if (!barge) continue;
      ctx.save();
      ctx.strokeStyle = capstan.isWinding ? COLORS.capstanActive : COLORS.chain;
      ctx.lineWidth = capstan.isWinding ? 3.5 : 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(capstan.x, capstan.y);
      ctx.lineTo(barge.x, barge.y);
      ctx.stroke();
      ctx.restore();
    }

    // Coral obstacles
    for (const coral of state.corals) {
      ctx.save();
      ctx.fillStyle = COLORS.coralDark;
      ctx.beginPath();
      ctx.arc(coral.x, coral.y, coral.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.coral;
      ctx.beginPath();
      ctx.arc(coral.x - 3, coral.y - 3, coral.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Barges
    for (const barge of state.barges) {
      ctx.save();
      ctx.translate(barge.x, barge.y);
      ctx.fillStyle = barge.damaged ? '#ff6f59' : barge.docked ? '#2ec4b6' : COLORS.barge;
      ctx.strokeStyle = COLORS.bargeTrim;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-barge.width / 2, -barge.height / 2, barge.width, barge.height, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Capstans
    for (const capstan of state.capstans) {
      ctx.save();
      ctx.translate(capstan.x, capstan.y);
      ctx.rotate(capstan.angle);
      ctx.fillStyle = capstan.isWinding ? COLORS.capstanActive : COLORS.capstan;
      ctx.beginPath();
      ctx.arc(0, 0, capstan.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#1b263b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-capstan.radius - 4, 0);
      ctx.lineTo(capstan.radius + 4, 0);
      ctx.moveTo(0, -capstan.radius - 4);
      ctx.lineTo(0, capstan.radius + 4);
      ctx.stroke();
      ctx.restore();
    }

    // Player
    const p = state.player;
    ctx.save();
    ctx.fillStyle = COLORS.player;
    ctx.strokeStyle = '#1b263b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
