export const GAME_STATES = {
  HOME: 'HOME',
  HOW_TO_PLAY: 'HOW_TO_PLAY',
  MISSION_SELECT: 'MISSION_SELECT',
  CAMERA_PERMISSION: 'CAMERA_PERMISSION',
  CALIBRATION: 'CALIBRATION',
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  TRACKING_LOST: 'TRACKING_LOST',
  MISSION_COMPLETED: 'MISSION_COMPLETED',
  RESULTS: 'RESULTS',
  PRIVACY: 'PRIVACY',
};

export const CONTROL_MODES = {
  WEBCAM: 'WEBCAM',
  KEYBOARD: 'KEYBOARD',
};

export const SCORING = {
  DIG_BITE: 10,
  UNLOAD_BASE: 20,
  ACCURATE_DUMP: 15,
  MISSION_COMPLETE: 100,
  NO_SPILL_BONUS: 30,
  DAMAGE_FREE_BONUS: 40,
  TIME_BONUS_PER_SEC: 2,
  COMBO_BONUS: 10,
};

export const BUCKET_BITE_PCT = 25; // 4 bites = 100% full bucket

/**
 * Mechanical joint rotation limits (in radians) for the articulated excavator.
 * Initial pose holds bucket cleanly above ground; range reaches both Dig Pit and Dumper.
 */
export const EXCAVATOR_LIMITS = {
  turretYaw: { min: -Math.PI * 0.72, max: Math.PI * 0.72, initial: -0.35 },
  boomPitch: { min: -0.62, max: 0.28, initial: -0.2 },
  dipperPitch: { min: -0.92, max: 0.55, initial: -0.3 },
  bucketPitch: { min: -0.88, max: 0.65, initial: 0.25 },
};

/**
 * Shared 3D world coordinates for gameplay zones and site vehicles.
 * Both the Left Soil Pit and Right Dump Truck sit on a ~3.84m arc around the turret.
 */
export const SITE_ZONES = {
  EXCAVATOR_BASE: [0, 0, 0],
  DIG_ZONE: {
    center: [-3.15, 0.35, 2.2],
    radius: 2.0,
    maxHeight: 2.1,
  },
  UNLOAD_ZONE: {
    center: [3.15, 1.35, 2.2],
    radius: 1.55,
    accurateRadius: 0.85,
    minHeight: 1.15,
    maxHeight: 3.6,
  },
  DUMP_TRUCK: {
    position: [3.15, 0, 2.2],
    rotationY: -0.45,
  },
};

export const MISSIONS = [
  {
    id: 'first-dig',
    number: 1,
    title: 'First Dig',
    subtitle: 'Excavation Basics',
    difficulty: 'ROOKIE',
    description:
      'Learn the ropes! Lower the bucket into the marked soil pit, pinch to scoop up to 100%, swing over the yellow dumper truck, and release to load.',
    targetSoilUnits: 400, // 4 full buckets (4 * 100%)
    timeLimit: null, // No fail timeout on training mission
    parTime: 120,
    digRadius: 2.05,
    gridConfig: { cols: 6, rows: 5, layers: 3, voxelSize: 0.56 },
    obstacles: [],
    starThresholds: { one: 150, two: 280, three: 380 },
  },
  {
    id: 'load-the-dumper',
    number: 2,
    title: 'Load the Dumper',
    subtitle: 'Beat the Site Clock',
    difficulty: 'OPERATOR',
    description:
      'Fill the dumper truck with 600% soil before time runs out! Keep steady grips to earn the No-Spill and Time Bonuses.',
    targetSoilUnits: 600, // 6 full buckets
    timeLimit: 150,
    parTime: 110,
    digRadius: 1.9,
    gridConfig: { cols: 6, rows: 5, layers: 3, voxelSize: 0.56 },
    obstacles: [
      {
        id: 'barrier-center',
        type: 'barrier',
        label: 'Safety Concrete Divider',
        position: [0.0, 0.45, 4.1],
        size: [1.5, 0.9, 0.55],
      },
    ],
    starThresholds: { one: 240, two: 420, three: 560 },
  },
  {
    id: 'precision-excavation',
    number: 3,
    title: 'Precision Excavation',
    subtitle: 'Tight Zone & Hazards',
    difficulty: 'FOREMAN',
    description:
      'Excavate 500% soil from a tighter pit flanked by steel beams and site pylons. Avoid collisions to claim the Damage-Free Bonus!',
    targetSoilUnits: 500, // 5 full buckets
    timeLimit: 165,
    parTime: 125,
    digRadius: 1.45,
    gridConfig: { cols: 5, rows: 4, layers: 3, voxelSize: 0.54 },
    obstacles: [
      {
        id: 'pylon-left',
        type: 'pillar',
        label: 'Steel H-Beam',
        position: [-1.45, 0.9, 2.7],
        size: [0.65, 1.8, 0.65],
      },
      {
        id: 'pylon-right',
        type: 'pillar',
        label: 'Concrete Generator',
        position: [1.25, 0.75, 2.45],
        size: [0.8, 1.5, 0.8],
      },
      {
        id: 'barrier-front',
        type: 'barrier',
        label: 'Caution Barrier',
        position: [-3.95, 0.45, 3.85],
        size: [1.3, 0.9, 0.55],
      },
    ],
    starThresholds: { one: 220, two: 400, three: 540 },
  },
];

export const ACHIEVEMENTS = [
  {
    id: 'first-dig',
    title: 'First Scoop',
    description: 'Dig your very first bucket of construction soil.',
    badge: '⛏️',
  },
  {
    id: 'mission-rookie',
    title: 'Site Rookie',
    description: 'Complete Mission 1 — First Dig.',
    badge: '🚧',
  },
  {
    id: 'no-spill',
    title: 'Steady Hands',
    description: 'Finish any mission with zero soil spills.',
    badge: '🪣',
  },
  {
    id: 'perfect-loader',
    title: 'Bullseye Loader',
    description: 'Deliver 3+ consecutive accurate center dumps in a mission.',
    badge: '🎯',
  },
  {
    id: 'speed-digger',
    title: 'Speed Digger',
    description: 'Complete any mission under 75 seconds.',
    badge: '⚡',
  },
  {
    id: 'damage-free',
    title: 'Zero Damage',
    description: 'Complete Mission 3 without hitting any site obstacles.',
    badge: '🛡️',
  },
  {
    id: 'excavation-expert',
    title: 'Master Operator',
    description: 'Earn 3 Stars on all three construction missions.',
    badge: '🏆',
  },
];

export const GESTURE_TYPES = {
  NONE: 'NONE',
  OPEN_PALM: 'OPEN_PALM',
  PINCH: 'PINCH',
  FIST: 'FIST',
  ACTIVE_CONTROL: 'ACTIVE_CONTROL',
};
