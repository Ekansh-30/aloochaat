import { clamp } from '../utils/helpers';

/**
 * Maps MediaPipe normalized [0..1] camera coordinates into:
 * 1) Mirrored, aspect-aware control axes [-1..1] around a calibrated neutral pose
 * 2) Viewport cursor coordinates [0..1] clamped inside the safe interaction area
 */
export class CoordinateMapper {
  constructor({
    deadZone = 0.12,
    sensitivity = 1.1,
    neutralX = 0.5,
    neutralY = 0.5,
    controlSpan = 0.3,
    cursorMargin = 0.035,
  } = {}) {
    this.deadZone = deadZone;
    this.sensitivity = sensitivity;
    this.neutralX = neutralX;
    this.neutralY = neutralY;
    this.controlSpan = controlSpan;
    this.cursorMargin = cursorMargin;
    this.videoWidth = 640;
    this.videoHeight = 480;
  }

  setConfig({ deadZone, sensitivity, neutralX, neutralY, videoWidth, videoHeight } = {}) {
    if (typeof deadZone === 'number') this.deadZone = deadZone;
    if (typeof sensitivity === 'number') this.sensitivity = sensitivity;
    if (typeof neutralX === 'number') this.neutralX = clamp(neutralX, 0.25, 0.75);
    if (typeof neutralY === 'number') this.neutralY = clamp(neutralY, 0.25, 0.75);
    if (typeof videoWidth === 'number' && videoWidth > 0) this.videoWidth = videoWidth;
    if (typeof videoHeight === 'number' && videoHeight > 0) this.videoHeight = videoHeight;
  }

  /**
   * Converts raw MediaPipe landmark coordinates to mirrored camera coordinates [0..1].
   */
  toMirrored(normX, normY) {
    return {
      x: clamp(1 - normX, 0, 1),
      y: clamp(normY, 0, 1),
    };
  }

  /**
   * Maps a normalized camera landmark (e.g. index fingertip 8) to game-screen
   * normalized coordinates [0..1], mapping the comfortable camera box [0.10..0.90]
   * to the usable screen region with aspect-aware centering.
   */
  mapToScreenCursor(normX, normY) {
    const mirrored = this.toMirrored(normX, normY);
    const activeMin = 0.1;
    const activeMax = 0.9;
    const normActiveX = (mirrored.x - activeMin) / (activeMax - activeMin);
    const normActiveY = (mirrored.y - activeMin) / (activeMax - activeMin);

    return {
      x: clamp(normActiveX, this.cursorMargin, 1 - this.cursorMargin),
      y: clamp(normActiveY, this.cursorMargin, 1 - this.cursorMargin),
      mirroredX: mirrored.x,
      mirroredY: mirrored.y,
    };
  }

  /**
   * Maps raw MediaPipe landmark coordinates into centered, aspect-ratio-normalized
   * control axes [-1..1] relative to the calibrated neutral hand position.
   *
   * @param {number} normX - Raw MediaPipe x in [0, 1]
   * @param {number} normY - Raw MediaPipe y in [0, 1]
   * @returns {{ x: number, y: number, mirroredX: number, mirroredY: number }}
   */
  map(normX, normY) {
    const mirrored = this.toMirrored(normX, normY);
    const minDim = Math.max(1, Math.min(this.videoWidth, this.videoHeight));
    const scaleX = this.videoWidth / minDim;
    const scaleY = this.videoHeight / minDim;

    // Moving hand right (mirrored.x > neutralX) -> +X
    // Moving hand up (mirrored.y < neutralY) -> +Y
    const rawX = ((mirrored.x - this.neutralX) * scaleX) / this.controlSpan;
    const rawY = ((this.neutralY - mirrored.y) * scaleY) / this.controlSpan;

    return {
      x: this.applyDeadZoneAndSensitivity(rawX),
      y: this.applyDeadZoneAndSensitivity(rawY),
      mirroredX: mirrored.x,
      mirroredY: mirrored.y,
    };
  }

  applyDeadZoneAndSensitivity(value) {
    const clamped = clamp(value, -1.6, 1.6);
    const absVal = Math.abs(clamped);
    if (absVal <= this.deadZone) return 0;

    const sign = Math.sign(clamped);
    const scaled = ((absVal - this.deadZone) / (1 - this.deadZone)) * this.sensitivity;
    return clamp(sign * scaled, -1, 1);
  }
}
