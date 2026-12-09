import { clamp, lerp } from '../utils/helpers';

/**
 * Velocity-adaptive exponential smoother:
 * - Low alpha when hand is steady (eliminates jitter)
 * - Higher alpha during intentional sweeps (reduces latency)
 */
export class MovementSmoother {
  constructor(minAlpha = 0.24, maxAlpha = 0.64) {
    this.minAlpha = minAlpha;
    this.maxAlpha = maxAlpha;
    this.initialized = false;
    this.x = 0;
    this.y = 0;
    this.cursorX = 0.5;
    this.cursorY = 0.5;
    this.thumbX = 0.5;
    this.thumbY = 0.5;
    this.pinchRatio = 1;
  }

  update(rawX, rawY, rawPinchRatio, rawCursorX = 0.5, rawCursorY = 0.5, rawThumbX = 0.5, rawThumbY = 0.5) {
    if (!this.initialized) {
      this.x = rawX;
      this.y = rawY;
      this.cursorX = rawCursorX;
      this.cursorY = rawCursorY;
      this.thumbX = rawThumbX;
      this.thumbY = rawThumbY;
      this.pinchRatio = rawPinchRatio;
      this.initialized = true;
    } else {
      const speed = Math.hypot(rawX - this.x, rawY - this.y);
      const dynamicAlpha = clamp(this.minAlpha + speed * 1.45, this.minAlpha, this.maxAlpha);
      this.x = lerp(this.x, rawX, dynamicAlpha);
      this.y = lerp(this.y, rawY, dynamicAlpha);

      const cursorSpeed = Math.hypot(rawCursorX - this.cursorX, rawCursorY - this.cursorY);
      const cursorAlpha = clamp(0.3 + cursorSpeed * 3.2, 0.3, 0.78);
      this.cursorX = lerp(this.cursorX, rawCursorX, cursorAlpha);
      this.cursorY = lerp(this.cursorY, rawCursorY, cursorAlpha);
      this.thumbX = lerp(this.thumbX, rawThumbX, cursorAlpha);
      this.thumbY = lerp(this.thumbY, rawThumbY, cursorAlpha);

      this.pinchRatio = lerp(this.pinchRatio, rawPinchRatio, 0.5);
    }

    return {
      x: this.x,
      y: this.y,
      cursorX: this.cursorX,
      cursorY: this.cursorY,
      thumbX: this.thumbX,
      thumbY: this.thumbY,
      pinchRatio: this.pinchRatio,
    };
  }

  reset() {
    this.initialized = false;
    this.x = 0;
    this.y = 0;
    this.cursorX = 0.5;
    this.cursorY = 0.5;
    this.thumbX = 0.5;
    this.thumbY = 0.5;
    this.pinchRatio = 1;
  }
}
