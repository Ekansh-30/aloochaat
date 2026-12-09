import { clamp, damp } from '../../utils/helpers';
import { EXCAVATOR_LIMITS } from '../gameplay/GameConstants';

/**
 * Centralized mechanical controller for the articulated excavator.
 * Translates normalized hand control inputs into smooth, bounded joint rotations.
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
  }

  /**
   * Advances joint targets and applies frame-rate independent damping.
   * @param {object} control - liveControlBuffer snapshot
   * @param {number} delta - frame delta in seconds
   * @param {boolean} active - whether gameplay is actively accepting controls
   */
  update(control, delta, active) {
    const dt = Math.min(delta, 0.05);

    if (active && control.isTracking) {
      // Turret swing (hand left/right)
      const turretSpeed = 1.45;
      this.targetTurretYaw = clamp(
        this.targetTurretYaw + control.turretInput * turretSpeed * dt,
        EXCAVATOR_LIMITS.turretYaw.min,
        EXCAVATOR_LIMITS.turretYaw.max
      );

      // Boom pitch: negative rotation.x raises the boom (+Z -> +Y)
      const boomSpeed = 1.05;
      this.targetBoomPitch = clamp(
        this.targetBoomPitch - control.boomInput * boomSpeed * dt,
        EXCAVATOR_LIMITS.boomPitch.min,
        EXCAVATOR_LIMITS.boomPitch.max
      );

      // Dipper articulation: extends/retracts slightly with horizontal & vertical motion
      const dipperSpeed = 0.85;
      this.targetDipperPitch = clamp(
        this.targetDipperPitch - control.dipperInput * dipperSpeed * dt,
        EXCAVATOR_LIMITS.dipperPitch.min,
        EXCAVATOR_LIMITS.dipperPitch.max
      );

      // Bucket curl: pinch closes bucket (curls inward), release opens bucket
      this.isBucketClosed = Boolean(control.bucketClosed);
      this.targetBucketPitch = this.isBucketClosed ? -0.78 : 0.42;
    }

    // Smooth mechanical damping even when paused/stopped so joints settle cleanly
    this.turretYaw = damp(this.turretYaw, this.targetTurretYaw, 9, dt);
    this.boomPitch = damp(this.boomPitch, this.targetBoomPitch, 9, dt);
    this.dipperPitch = damp(this.dipperPitch, this.targetDipperPitch, 8, dt);
    this.bucketPitch = damp(this.bucketPitch, this.targetBucketPitch, 12, dt);

    return {
      turretYaw: this.turretYaw,
      boomPitch: this.boomPitch,
      dipperPitch: this.dipperPitch,
      bucketPitch: this.bucketPitch,
      isBucketClosed: this.isBucketClosed,
    };
  }
}
