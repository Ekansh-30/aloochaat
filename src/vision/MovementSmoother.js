import { lerp } from '../utils/helpers';

/**
 * Exponential moving average smoother to eliminate webcam jitter
 * without introducing sluggish latency.
 */
export class MovementSmoother {
  constructor(alpha = 0.28) {
    this.alpha = alpha;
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
      this.x = lerp(this.x, rawX, this.alpha);
      this.y = lerp(this.y, rawY, this.alpha);
      this.pinchRatio = lerp(this.pinchRatio, rawPinchRatio, 0.4);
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
