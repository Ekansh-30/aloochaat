import { auraLiveChannel } from '../../aura/auraStore';
import { clamp, damp } from '../../utils/helpers';
import { CONTROL_MODES, EXCAVATOR_LIMITS, GAME_STATES, SITE_ZONES } from '../gameplay/GameConstants';

const AUTO_DIG_YAW = -0.94;
const AUTO_DIG_BOOM = 0.06;
const AUTO_DIG_DIPPER = -0.32;

const AUTO_TRUCK_YAW = 0.8;
const AUTO_TRUCK_BOOM = -0.48;
const AUTO_TRUCK_DIPPER = -0.26;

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

function moveToward(current, target, maxDelta) {
  const diff = target - current;
  if (Math.abs(diff) <= maxDelta) return target;
  return current + Math.sign(diff) * maxDelta;
}

/**
 * Centralized mechanical controller for the articulated excavator.
 * Reads AURA autonomous tasks / voice motions, webcam hand tracking, or keyboard fallback,
 * enforces physical bounds, and smoothly interpolates joint angles.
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

  stepAuraAutoTask(task, dt, gameStateSnapshot) {
    const bucketFill = gameStateSnapshot?.bucketFill ?? 0;
    const inUnloadZone = Boolean(gameStateSnapshot?.inUnloadZone);
    const missionCompleted = gameStateSnapshot?.gameState === GAME_STATES.MISSION_COMPLETED;

    if (missionCompleted) {
      auraLiveChannel.autoTask = null;
      return;
    }

    if (task.phase === 'INIT') {
      if (task.type === 'UNLOAD_ONE' || (bucketFill >= 100 && task.type !== 'DIG_ONE')) {
        task.phase = 'LIFT_FOR_TRUCK';
      } else {
        task.phase = this.turretYaw > 0.15 ? 'LIFT_CLEAR' : 'MOVE_TO_PIT';
      }
    }

    const yawStep = 1.9 * dt;
    const boomStep = 1.35 * dt;
    const dipperStep = 1.2 * dt;

    switch (task.phase) {
      case 'LIFT_CLEAR': {
        auraLiveChannel.targetZone = 'DIG_ZONE';
        this.targetBoomPitch = moveToward(this.targetBoomPitch, -0.46, boomStep);
        this.targetDipperPitch = moveToward(this.targetDipperPitch, AUTO_DIG_DIPPER, dipperStep);
        this.isBucketClosed = bucketFill > 0;
        if (Math.abs(this.boomPitch - -0.46) < 0.09) {
          task.phase = 'MOVE_TO_PIT';
        }
        break;
      }

      case 'MOVE_TO_PIT': {
        auraLiveChannel.targetZone = 'DIG_ZONE';
        this.targetTurretYaw = moveToward(this.targetTurretYaw, AUTO_DIG_YAW, yawStep);
        this.targetBoomPitch = moveToward(this.targetBoomPitch, -0.22, boomStep);
        this.targetDipperPitch = moveToward(this.targetDipperPitch, AUTO_DIG_DIPPER, dipperStep);
        this.isBucketClosed = false;
        if (Math.abs(this.turretYaw - AUTO_DIG_YAW) < 0.08) {
          task.phase = 'SCOOPING';
        }
        break;
      }

      case 'SCOOPING': {
        auraLiveChannel.targetZone = 'DIG_ZONE';
        this.targetTurretYaw = moveToward(this.targetTurretYaw, AUTO_DIG_YAW, yawStep);
        this.targetBoomPitch = moveToward(this.targetBoomPitch, AUTO_DIG_BOOM, boomStep);
        this.targetDipperPitch = moveToward(this.targetDipperPitch, AUTO_DIG_DIPPER, dipperStep);
        if (this.boomPitch > -0.08) {
          this.isBucketClosed = true;
        }
        if (bucketFill >= 100) {
          if (task.type === 'DIG_ONE') {
            task.phase = 'LIFT_DONE';
          } else {
            task.phase = 'LIFT_FOR_TRUCK';
          }
        }
        break;
      }

      case 'LIFT_DONE': {
        auraLiveChannel.targetZone = 'EXCAVATOR';
        this.targetBoomPitch = moveToward(this.targetBoomPitch, -0.44, boomStep);
        this.isBucketClosed = true;
        if (this.boomPitch <= -0.36) {
          const cb = task.onComplete;
          auraLiveChannel.autoTask = null;
          if (cb) cb('Bucket 100% bhar gaya! Say "Truck bharo" to unload.');
        }
        break;
      }

      case 'LIFT_FOR_TRUCK': {
        auraLiveChannel.targetZone = 'DUMP_TRUCK';
        this.isBucketClosed = true;
        this.targetBoomPitch = moveToward(this.targetBoomPitch, AUTO_TRUCK_BOOM, boomStep);
        this.targetDipperPitch = moveToward(this.targetDipperPitch, AUTO_TRUCK_DIPPER, dipperStep);
        if (this.boomPitch <= -0.38) {
          task.phase = 'SWING_TO_TRUCK';
        }
        break;
      }

      case 'SWING_TO_TRUCK': {
        auraLiveChannel.targetZone = 'DUMP_TRUCK';
        this.isBucketClosed = true;
        this.targetTurretYaw = moveToward(this.targetTurretYaw, AUTO_TRUCK_YAW, yawStep);
        this.targetBoomPitch = moveToward(this.targetBoomPitch, AUTO_TRUCK_BOOM, boomStep);
        this.targetDipperPitch = moveToward(this.targetDipperPitch, AUTO_TRUCK_DIPPER, dipperStep);
        if (Math.abs(this.turretYaw - AUTO_TRUCK_YAW) < 0.06 && (inUnloadZone || Math.abs(this.turretYaw - AUTO_TRUCK_YAW) < 0.03)) {
          task.phase = 'DUMPING';
        }
        break;
      }

      case 'DUMPING': {
        auraLiveChannel.targetZone = 'DUMP_TRUCK';
        this.targetTurretYaw = moveToward(this.targetTurretYaw, AUTO_TRUCK_YAW, yawStep);
        this.targetBoomPitch = moveToward(this.targetBoomPitch, AUTO_TRUCK_BOOM, boomStep);
        this.targetDipperPitch = moveToward(this.targetDipperPitch, AUTO_TRUCK_DIPPER, dipperStep);
        this.isBucketClosed = false;
        if (bucketFill <= 0) {
          if (task.type === 'AUTO_PILOT') {
            task.phase = 'LIFT_CLEAR';
          } else {
            const cb = task.onComplete;
            auraLiveChannel.autoTask = null;
            if (cb) cb('Mitti dumper mein load ho gayi! Awesome!');
          }
        }
        break;
      }

      default:
        auraLiveChannel.autoTask = null;
        break;
    }

    this.targetBucketPitch = this.isBucketClosed ? -0.78 : 0.36;
    this.motionIntensity = 0.72;
  }

  update(
    control,
    delta,
    active,
    { controlMode = CONTROL_MODES.WEBCAM, obstacles = [], onObstacleHit, gameStateSnapshot } = {}
  ) {
    const dt = Math.min(delta, 0.05);
    this.motionIntensity = 0;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (auraLiveChannel.activeMotion && auraLiveChannel.activeMotion.expiresAt <= now) {
      auraLiveChannel.activeMotion = null;
    }

    // Cancel AURA automation immediately if operator manually steers via keyboard
    if (
      active &&
      auraLiveChannel.autoTask &&
      (control.keyboard?.turret !== 0 ||
        control.keyboard?.boom !== 0 ||
        control.keyboard?.dipper !== 0)
    ) {
      auraLiveChannel.autoTask = null;
    }

    // 1. Closed-loop AURA Automation
    if (active && auraLiveChannel.autoTask) {
      this.stepAuraAutoTask(auraLiveChannel.autoTask, dt, gameStateSnapshot);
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

    let turretAxis = 0;
    let boomAxis = 0;
    let dipperAxis = 0;
    let desiredBucketClosed = this.isBucketClosed;
    let hasLiveInput = false;

    if (active) {
      if (auraLiveChannel.activeMotion) {
        const am = auraLiveChannel.activeMotion;
        turretAxis = am.turretInput ?? 0;
        boomAxis = am.boomInput ?? 0;
        dipperAxis = am.dipperInput ?? 0;
        desiredBucketClosed =
          typeof am.bucketClosed === 'boolean' ? am.bucketClosed : this.isBucketClosed;
        hasLiveInput = true;
      } else if (controlMode === CONTROL_MODES.KEYBOARD) {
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
