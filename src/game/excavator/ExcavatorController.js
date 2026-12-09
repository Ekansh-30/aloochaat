import { clamp, damp } from '../../utils/helpers';
import { CONTROL_MODES, EXCAVATOR_LIMITS, SITE_ZONES } from '../gameplay/GameConstants';

/**
 * Exact forward kinematics matching ExcavatorBody -> Boom -> Dipper -> Bucket -> bucketTipRef
 * so ground clearance, dumper hull, and mission obstacle collisions match the rendered bucket tip.
 */
function computeBucketWorldEstimate(turretYaw, boomPitch, dipperPitch, bucketPitch = -0.2) {
  const cosK = Math.cos(bucketPitch);
  const sinK = Math.sin(bucketPitch);
  const tipInDipperY = -1.85 + (-0.4 * cosK - 0.2 * sinK);
  const tipInDipperZ = -0.4 * sinK + 0.2 * cosK;

  const cosD = Math.cos(dipperPitch);
  const sinD = Math.sin(dipperPitch);
  const tipInBoomY = 0.85 + (tipInDipperY * cosD - tipInDipperZ * sinD);
  const tipInBoomZ = 2.7 + (tipInDipperY * sinD + tipInDipperZ * cosD);

  const cosB = Math.cos(boomPitch);
  const sinB = Math.sin(boomPitch);
  const tipInUpperX = 0.15;
  const tipInUpperY = 1.3 + (tipInBoomY * cosB - tipInBoomZ * sinB);
  const tipInUpperZ = 0.62 + (tipInBoomY * sinB + tipInBoomZ * cosB);

  const cosT = Math.cos(turretYaw);
  const sinT = Math.sin(turretYaw);
  return {
    x: tipInUpperX * cosT + tipInUpperZ * sinT,
    y: tipInUpperY,
    z: -tipInUpperX * sinT + tipInUpperZ * cosT,
  };
}

function isInsideTruckSolidHull(pos) {
  const [tx, , tz] = SITE_ZONES.DUMP_TRUCK.position;
  const rotY = SITE_ZONES.DUMP_TRUCK.rotationY;
  const dx = pos.x - tx;
  const dz = pos.z - tz;

  const cos = Math.cos(-rotY);
  const sin = Math.sin(-rotY);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;

  // Solid truck cab (lz < -0.45) is tall; dump bed walls block below y = 1.12
  const inFootprint = Math.abs(lx) < 1.12 && lz > -2.0 && lz < 1.85;
  if (!inFootprint) return false;
  if (lz < -0.45 && pos.y < 1.88) return true;
  if (pos.y < 1.12) return true;
  return false;
}

function findHitObstacle(pos, obstacles = []) {
  const pad = 0.32;
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const [ox, oy, oz] = obs.position;
    const [sx, sy, sz] = obs.size;
    if (
      Math.abs(pos.x - ox) <= sx * 0.5 + pad &&
      Math.abs(pos.y - oy) <= sy * 0.5 + pad &&
      Math.abs(pos.z - oz) <= sz * 0.5 + pad
    ) {
      return obs;
    }
  }
  return null;
}

/**
 * Centralized mechanical controller for the articulated excavator.
 * Reads either webcam hand tracking or keyboard fallback, enforces ground/truck/obstacle
 * physical bounds, and smoothly interpolates joint angles.
 */
export class ExcavatorController {
  constructor() {
    this.reset();
  }

  reset() {
    this.turretYaw = EXCAVATOR_LIMITS.turretYaw.initial;
    this.boomPitch = EXCAVATOR_LIMITS.boomPitch.initial;
    this.dipperPitch = EXCAVATOR_LIMITS.dipperPitch.initial;
    this.bucketPitch = EXCAVATOR_LIMITS.bucketPitch.initial;

    this.targetTurretYaw = this.turretYaw;
    this.targetBoomPitch = this.boomPitch;
    this.targetDipperPitch = this.dipperPitch;
    this.targetBucketPitch = this.bucketPitch;

    this.isBucketClosed = false;
    this.motionIntensity = 0;
  }

  update(control, delta, active, { controlMode = CONTROL_MODES.WEBCAM, obstacles = [], onObstacleHit } = {}) {
    const dt = Math.min(delta, 0.05);
    this.motionIntensity = 0;

    let turretAxis = 0;
    let boomAxis = 0;
    let dipperAxis = 0;
    let desiredBucketClosed = this.isBucketClosed;
    let hasLiveInput = false;

    if (active) {
      if (controlMode === CONTROL_MODES.KEYBOARD) {
        turretAxis = control.keyboard.turret;
        boomAxis = control.keyboard.boom;
        dipperAxis = control.keyboard.dipper;
        desiredBucketClosed = control.keyboard.bucketClosed;
        hasLiveInput = true;
      } else if (control.isTracking) {
        turretAxis = control.turretInput;
        boomAxis = control.boomInput;
        dipperAxis = control.dipperInput;
        desiredBucketClosed = Boolean(control.bucketClosed);
        hasLiveInput = true;
      } else if (control.keyboard?.active) {
        turretAxis = control.keyboard.turret;
        boomAxis = control.keyboard.boom;
        dipperAxis = control.keyboard.dipper;
        desiredBucketClosed = control.keyboard.bucketClosed;
        hasLiveInput = true;
      }
    }

    // Immediate safety freeze when tracking is lost or game is paused
    if (!active || !hasLiveInput) {
      this.targetTurretYaw = this.turretYaw;
      this.targetBoomPitch = this.boomPitch;
      this.targetDipperPitch = this.dipperPitch;
      return {
        turretYaw: this.turretYaw,
        boomPitch: this.boomPitch,
        dipperPitch: this.dipperPitch,
        bucketPitch: this.bucketPitch,
        isBucketClosed: this.isBucketClosed,
        motionIntensity: 0,
      };
    }

    const turretSpeed = 1.65;
    const boomSpeed = 1.1;
    const dipperSpeed = 1.0;

    const candidateTurret = clamp(
      this.targetTurretYaw + turretAxis * turretSpeed * dt,
      EXCAVATOR_LIMITS.turretYaw.min,
      EXCAVATOR_LIMITS.turretYaw.max
    );
    const candidateBoom = clamp(
      this.targetBoomPitch - boomAxis * boomSpeed * dt,
      EXCAVATOR_LIMITS.boomPitch.min,
      EXCAVATOR_LIMITS.boomPitch.max
    );

    // Independent dipper control via depth push/pull or Q/E, with gentle reach compensation when idle
    const coordinatedDipper =
      Math.abs(dipperAxis) > 0.02
        ? this.targetDipperPitch - dipperAxis * dipperSpeed * dt
        : this.targetDipperPitch - boomAxis * 0.12 * dt;

    const candidateDipper = clamp(
      coordinatedDipper,
      EXCAVATOR_LIMITS.dipperPitch.min,
      EXCAVATOR_LIMITS.dipperPitch.max
    );

    const nextBucketPitchTarget = desiredBucketClosed ? -0.78 : 0.36;
    const estPos = computeBucketWorldEstimate(
      candidateTurret,
      candidateBoom,
      candidateDipper,
      nextBucketPitchTarget
    );

    // Floor protection: allow dipping inside soil pit (-0.08), keep solid floor >= 0.04 elsewhere
    const distToPit = Math.hypot(
      estPos.x - SITE_ZONES.DIG_ZONE.center[0],
      estPos.z - SITE_ZONES.DIG_ZONE.center[2]
    );
    const minAllowedY = distToPit <= 2.15 ? -0.08 : 0.04;

    let nextBoom = candidateBoom;
    const nextDipper = candidateDipper;
    if (estPos.y < minAllowedY && nextBoom > this.targetBoomPitch) {
      nextBoom = this.targetBoomPitch;
    }

    const postFloorPos = computeBucketWorldEstimate(
      candidateTurret,
      nextBoom,
      nextDipper,
      nextBucketPitchTarget
    );
    const hitTruck = isInsideTruckSolidHull(postFloorPos);
    const hitObstacle = findHitObstacle(postFloorPos, obstacles);

    if (hitObstacle) {
      if (onObstacleHit) onObstacleHit(hitObstacle.label);
    } else if (!hitTruck) {
      this.targetTurretYaw = candidateTurret;
      this.targetBoomPitch = nextBoom;
      this.targetDipperPitch = nextDipper;
    } else {
      // Allow raising boom freely above truck wall and swinging away from truck
      if (nextBoom < this.targetBoomPitch) {
        this.targetBoomPitch = nextBoom;
      }
      if (turretAxis < 0) {
        this.targetTurretYaw = candidateTurret;
      }
    }

    this.isBucketClosed = desiredBucketClosed;
    this.targetBucketPitch = nextBucketPitchTarget;
    this.motionIntensity = Math.min(1, Math.hypot(turretAxis, boomAxis, dipperAxis));

    this.turretYaw = damp(this.turretYaw, this.targetTurretYaw, 11, dt);
    this.boomPitch = damp(this.boomPitch, this.targetBoomPitch, 11, dt);
    this.dipperPitch = damp(this.dipperPitch, this.targetDipperPitch, 10, dt);
    this.bucketPitch = damp(this.bucketPitch, this.targetBucketPitch, 14, dt);

    return {
      turretYaw: this.turretYaw,
      boomPitch: this.boomPitch,
      dipperPitch: this.dipperPitch,
      bucketPitch: this.bucketPitch,
      isBucketClosed: this.isBucketClosed,
      motionIntensity: this.motionIntensity,
    };
  }
}
