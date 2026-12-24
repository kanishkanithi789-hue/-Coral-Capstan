export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 13;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.animTime = 0;
    this.isMoving = false;
    this.activeCapstan = null;
    this.respawnX = x;
    this.respawnY = y;
    this.isFalling = false;
    this.fallTimer = 0;
  }
}

export class Capstan {
  constructor({ id, x, y, bargeId, maxChain = 460, maxRotations = 12 }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.bargeId = bargeId;
    this.maxChain = maxChain;
    this.angle = 0;
    this.isWinding = false;
    this.direction = 0; // 1 = CW, -1 = CCW, 0 = idle
    this.rotationProgress = 0;
    this.maxRotations = maxRotations;
    this.tension = 0;
    this.ratchetClickTimer = 0;
    this.lastToothIndex = 0;
    this.connectedTargetIndex = null;
    this.isOverloaded = false;
  }
}

export class Barge {
  constructor({ id, x, y, width = 54, height = 32, mass = 1.8, drag = 0.93 }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.mass = mass;
    this.drag = drag;
    this.vx = 0;
    this.vy = 0;
    this.docked = false;
    this.damaged = false;
    this.trappedTimer = 0;
  }
}

export class CoralObstacle {
  constructor({ x, y, radius }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
  }
}

export class TargetZone {
  constructor({ x, y, radius = 34, bargeId = null, isDestination = false, isCheckpoint = false }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.bargeId = bargeId;
    this.isDestination = isDestination;
    this.isCheckpoint = isCheckpoint;
    this.reached = false;
  }
}

export class CalcifyingBarrier {
  constructor({ x, y, width = 90, height = 22, period = 10, activeDuration = 4, phase = 0 }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.period = period;
    this.activeDuration = activeDuration;
    this.phase = phase;
    this.state = 'inactive'; // 'inactive' | 'warning' | 'active'
    this.growth = 0;
  }
}

export class UnstableTile {
  constructor({ x, y, width = 64, height = 80 }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.timer = 2.0;
    this.state = 'intact'; // 'intact' | 'crumbling' | 'collapsed'
    this.fallOffset = 0;
  }
}
