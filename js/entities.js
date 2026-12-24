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
  }
}

export class Capstan {
  constructor({ id, x, y, bargeId, maxChain = 460 }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.bargeId = bargeId;
    this.maxChain = maxChain;
    this.angle = 0;
    this.isWinding = false;
    this.connectedTargetIndex = null;
  }
}

export class Barge {
  constructor({ id, x, y, width = 54, height = 32 }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.vx = 0;
    this.vy = 0;
    this.docked = false;
    this.damaged = false;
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
  constructor({ x, y, radius = 34, bargeId = null, isDestination = false }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.bargeId = bargeId;
    this.isDestination = isDestination;
  }
}
