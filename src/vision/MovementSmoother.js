import { clamp, lerp } from '../utils/helpers';

/**
 * Velocity-adaptive exponential smoother:
 * - Low alpha when hand is steady (eliminates jitter)
 * - Higher alpha during intentional sweeps (reduces lag)
 */
export class MovementSmoother {
  constructor(minAlpha = 0.2, maxAlpha = 0.55) {
    this.minAlpha = minAlpha;
    this.maxAlpha = maxAlpha;
    this.initialized = false;
    this.x = 0;
    this.y = 0;
    this.pinchRatio = 1;
  }

  update(rawX, rawY, rawPinchRatio) {
    if (!this.initialized) {
      this.x = rawX;
      this.y = rawY;
      this.pinchRatio = rawPinchRatio;
      this.initialized = true;
    } else {
      const speed = Math.hypot(rawX - this.x, rawY - this.y);
      const dynamicAlpha = clamp(this.minAlpha + speed * 1.4, this.minAlpha, this.maxAlpha);
      this.x = lerp(this.x, rawX, dynamicAlpha);
      this.y = lerp(this.y, rawY, dynamicAlpha);
      this.pinchRatio = lerp(this.pinchRatio, rawPinchRatio, 0.45);
    }

    return {
      x: this.x,
      y: this.y,
      pinchRatio: this.pinchRatio,
    };
  }

  reset() {
    this.initialized = false;
    this.x = 0;
    this.y = 0;
    this.pinchRatio = 1;
  }
}
