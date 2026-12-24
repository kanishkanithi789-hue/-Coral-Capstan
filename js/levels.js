export const LEVELS = [
  {
    name: 'Harbor Berth',
    parTime: 22,
    hasCalcifyingBarriers: false,
    hasUnstableTiles: false,
    current: { vx: -14, vy: 8 },
    tutorialSteps: [
      '1. Walk to a Capstan node (WASD / Arrows)',
      '2. Hold [Space] / [E] or Click & Hold to wind chain',
      '3. Haul the heavy barge to the Destination marker',
    ],
    dockBounds: { x: 20, y: 20, width: 760, height: 80 },
    playerStart: { x: 120, y: 60 },
    capstans: [
      { id: 'c1', x: 280, y: 82, bargeId: 'b1' },
      { id: 'c2', x: 520, y: 82, bargeId: 'b1' },
    ],
    barges: [
      { id: 'b1', x: 400, y: 390, width: 58, height: 34 },
    ],
    targets: [
      { x: 280, y: 175, radius: 34, bargeId: null },
      { x: 520, y: 175, radius: 36, bargeId: 'b1', isDestination: true },
    ],
    corals: [
      { x: 190, y: 285, radius: 26 },
      { x: 610, y: 285, radius: 26 },
    ],
  },
  {
    name: 'Twin Winch',
    parTime: 28,
    hasCalcifyingBarriers: false,
    hasUnstableTiles: false,
    current: { vx: -22, vy: 14 },
    dockBounds: { x: 20, y: 20, width: 760, height: 80 },
    playerStart: { x: 100, y: 60 },
    capstans: [
      { id: 'c1', x: 240, y: 82, bargeId: 'b1', maxRotations: 10 },
      { id: 'c2', x: 560, y: 82, bargeId: 'b1', maxRotations: 10 },
    ],
    barges: [
      { id: 'b1', x: 200, y: 405, width: 64, height: 36, mass: 2.6 },
    ],
    targets: [
      { x: 240, y: 240, radius: 34, bargeId: null, isCheckpoint: true },
      { x: 420, y: 210, radius: 34, bargeId: null, isCheckpoint: true },
      { x: 560, y: 175, radius: 36, bargeId: 'b1', isDestination: true },
    ],
    corals: [
      { x: 380, y: 310, radius: 40 },
      { x: 160, y: 210, radius: 24 },
    ],
  },
  {
    name: 'Coral Channel',
    parTime: 34,
    hasCalcifyingBarriers: true,
    current: { vx: -18, vy: 10 },
    cyclePeriod: 8,
    currentZones: [
      { x: 40, y: 120, width: 340, height: 170, vx: -28, vy: 6, label: 'Westward Jet' },
      { x: 420, y: 240, width: 340, height: 190, vx: 26, vy: -10, label: 'Eastward Eddy' },
    ],
    barriers: [
      { x: 340, y: 240, width: 100, height: 20, period: 9, activeDuration: 3.5, phase: 1.5 },
    ],
    dockBounds: { x: 20, y: 20, width: 760, height: 80 },
    playerStart: { x: 400, y: 58 },
    capstans: [
      { id: 'c1', x: 180, y: 82, bargeId: 'b1', maxRotations: 11 },
      { id: 'c2', x: 400, y: 82, bargeId: 'b1', maxRotations: 11 },
      { id: 'c3', x: 620, y: 82, bargeId: 'b1', maxRotations: 11 },
    ],
    barges: [
      { id: 'b1', x: 180, y: 415, width: 58, height: 32, mass: 2.3 },
    ],
    targets: [
      { x: 260, y: 290, radius: 32, bargeId: null, isCheckpoint: true },
      { x: 470, y: 220, radius: 32, bargeId: null, isCheckpoint: true },
      { x: 620, y: 165, radius: 34, bargeId: 'b1', isDestination: true },
    ],
    corals: [
      { x: 380, y: 340, radius: 36 },
      { x: 120, y: 260, radius: 28 },
      { x: 560, y: 310, radius: 30 },
    ],
  },
  {
    name: 'Cross-Current',
    parTime: 36,
    hasCalcifyingBarriers: true,
    hasUnstableTiles: true,
    current: { vx: -26, vy: 14 },
    cyclePeriod: 7,
    currentZones: [
      { x: 50, y: 130, width: 320, height: 180, vx: -34, vy: 12, label: 'Strong Surge' },
      { x: 430, y: 210, width: 320, height: 190, vx: 32, vy: -14, label: 'Riptide' },
    ],
    unstableTiles: [
      { x: 240, y: 20, width: 64, height: 80 },
      { x: 490, y: 20, width: 64, height: 80 },
    ],
    barriers: [
      { x: 250, y: 250, width: 105, height: 22, period: 9, activeDuration: 3.5, phase: 0 },
      { x: 470, y: 215, width: 105, height: 22, period: 9, activeDuration: 3.5, phase: 4.5 },
    ],
    dockBounds: { x: 20, y: 20, width: 760, height: 80 },
    playerStart: { x: 100, y: 58 },
    capstans: [
      { id: 'c1', x: 165, y: 82, bargeId: 'b1', maxRotations: 12 },
      { id: 'c2', x: 400, y: 82, bargeId: 'b1', maxRotations: 12 },
      { id: 'c3', x: 635, y: 82, bargeId: 'b1', maxRotations: 12 },
    ],
    barges: [
      { id: 'b1', x: 155, y: 415, width: 64, height: 34, mass: 2.8 },
    ],
    targets: [
      { x: 260, y: 315, radius: 32, bargeId: null, isCheckpoint: true },
      { x: 460, y: 270, radius: 32, bargeId: null, isCheckpoint: true },
      { x: 635, y: 170, radius: 34, bargeId: 'b1', isDestination: true },
    ],
    corals: [
      { x: 365, y: 355, radius: 34 },
      { x: 550, y: 330, radius: 32 },
      { x: 130, y: 230, radius: 24 },
    ],
  },
  {
    name: 'Reef Gauntlet',
    parTime: 44,
    hasCalcifyingBarriers: true,
    hasUnstableTiles: true,
    current: { vx: -24, vy: 12 },
    cyclePeriod: 7,
    currentZones: [
      { x: 40, y: 125, width: 340, height: 185, vx: -32, vy: 10, label: 'Abyssal Jet' },
      { x: 420, y: 215, width: 340, height: 195, vx: 30, vy: -12, label: 'Reef Undertow' },
    ],
    unstableTiles: [
      { x: 215, y: 20, width: 60, height: 80 },
      { x: 370, y: 20, width: 60, height: 80 },
      { x: 525, y: 20, width: 60, height: 80 },
    ],
    barriers: [
      { x: 220, y: 255, width: 100, height: 20, period: 8.5, activeDuration: 3.2, phase: 0 },
      { x: 470, y: 210, width: 100, height: 20, period: 8.5, activeDuration: 3.2, phase: 4.25 },
    ],
    dockBounds: { x: 20, y: 20, width: 760, height: 80 },
    playerStart: { x: 75, y: 60 },
    capstans: [
      { id: 'c1', x: 140, y: 82, bargeId: 'b1', maxChain: 540, maxRotations: 13 },
      { id: 'c2', x: 315, y: 82, bargeId: 'b1', maxChain: 540, maxRotations: 13 },
      { id: 'c3', x: 490, y: 82, bargeId: 'b1', maxChain: 540, maxRotations: 13 },
      { id: 'c4', x: 665, y: 82, bargeId: 'b1', maxChain: 540, maxRotations: 13 },
    ],
    barges: [
      { id: 'b1', x: 130, y: 420, width: 66, height: 36, mass: 3.2, drag: 0.91 },
    ],
    targets: [
      { x: 210, y: 330, radius: 32, bargeId: null, isCheckpoint: true },
      { x: 390, y: 295, radius: 32, bargeId: null, isCheckpoint: true },
      { x: 545, y: 250, radius: 32, bargeId: null, isCheckpoint: true },
      { x: 665, y: 165, radius: 34, bargeId: 'b1', isDestination: true },
    ],
    corals: [
      { x: 280, y: 225, radius: 28 },
      { x: 350, y: 365, radius: 32 },
      { x: 490, y: 335, radius: 30 },
      { x: 600, y: 285, radius: 28 },
    ],
  },
];
