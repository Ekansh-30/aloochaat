import { clamp } from '../utils/helpers';

/**
 * Maps MediaPipe normalized [0..1] image coordinates into centered [-1..1]
 * control axes with mirroring, dead zone, and configurable sensitivity.
 */
export class CoordinateMapper {
  constructor({ deadZone = 0.12, sensitivity = 1.0 } = {}) {
    this.deadZone = deadZone;
    this.sensitivity = sensitivity;
  }

  setConfig({ deadZone, sensitivity }) {
    if (typeof deadZone === 'number') this.deadZone = deadZone;
    if (typeof sensitivity === 'number') this.sensitivity = sensitivity;
  }

  /**
   * @param {number} normX - MediaPipe x in [0, 1] (left-to-right in camera frame)
   * @param {number} normY - MediaPipe y in [0, 1] (top-to-bottom in camera frame)
   * @returns {{ x: number, y: number }} Centered axes in [-1, 1]
   */
  map(normX, normY) {
    // Mirror X so moving hand right in front of webcam produces positive X
    const rawX = (0.5 - normX) * 2;
    // Invert Y so moving hand up produces positive Y
    const rawY = (0.5 - normY) * 2;

    return {
      x: this.applyDeadZoneAndSensitivity(rawX),
      y: this.applyDeadZoneAndSensitivity(rawY),
    };
  }

  applyDeadZoneAndSensitivity(value) {
    const absVal = Math.abs(value);
    if (absVal <= this.deadZone) return 0;

    const sign = Math.sign(value);
    const scaled = ((absVal - this.deadZone) / (1 - this.deadZone)) * this.sensitivity;
    return clamp(sign * scaled, -1, 1);
  }
}
