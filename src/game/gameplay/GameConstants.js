export const GAME_STATES = {
  HOME: 'HOME',
  CAMERA_PERMISSION: 'CAMERA_PERMISSION',
  CALIBRATION: 'CALIBRATION',
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  TRACKING_LOST: 'TRACKING_LOST',
  MISSION_COMPLETED: 'MISSION_COMPLETED',
  RESULTS: 'RESULTS',
};

export const SCORING = {
  DIG_SUCCESS: 10,
  UNLOAD_SUCCESS: 20,
  MISSION_COMPLETE: 100,
};

/**
 * Mechanical joint rotation limits (in radians) for the articulated excavator.
 * Designed so the arm can reach both the digging soil pile and the dump truck bed.
 */
export const EXCAVATOR_LIMITS = {
  turretYaw: { min: -Math.PI * 0.75, max: Math.PI * 0.75, initial: 0.25 },
  boomPitch: { min: -0.65, max: 0.65, initial: 0.15 },
  dipperPitch: { min: -0.95, max: 0.55, initial: -0.35 },
  bucketPitch: { min: -0.9, max: 0.85, initial: -0.25 }, // negative = closed/curled, positive = open/dumped
};

/**
 * Shared 3D world coordinates for gameplay zones and site props.
 * Keeping these centralized ensures visual props and collision checks stay aligned.
 */
export const SITE_ZONES = {
  EXCAVATOR_BASE: [0, 0, 0],
  DIG_ZONE: {
    center: [-3.6, 0.45, 3.2],
    radius: 2.1,
    maxHeight: 2.1,
  },
  UNLOAD_ZONE: {
    center: [3.8, 1.35, 2.4],
    radius: 2.0,
    minHeight: 0.8,
  },
  DUMP_TRUCK: {
    position: [4.2, 0, 2.4],
    rotationY: -0.35,
  },
};

export const MISSIONS = [
  {
    id: 'foundation-excavation',
    title: 'Foundation Excavation',
    description:
      'Scoop soil from the left excavation pile using a pinch gesture, swing over to the dump truck on the right, and release your pinch to unload.',
    targetLoads: 5,
    bucketCapacity: 1, // 1 unit per scoop
  },
];

export const GESTURE_TYPES = {
  NONE: 'NONE',
  OPEN_PALM: 'OPEN_PALM',
  PINCH: 'PINCH',
  ACTIVE_CONTROL: 'ACTIVE_CONTROL',
};
