import { useGameStore } from '../../store/gameStore';
import { distance2D } from '../../utils/helpers';
import { SITE_ZONES } from '../gameplay/GameConstants';

/**
 * Evaluates bucket world position against Digging and Unloading zones,
 * enforcing realistic scoop (close bucket in dig zone) and dump (open bucket in unload zone).
 */
export class DiggingSystem {
  constructor() {
    this.wasBucketClosed = false;
    this.lastInDigZone = false;
    this.lastInUnloadZone = false;
  }

  isInsideDigZone(pos) {
    const { center, radius, maxHeight } = SITE_ZONES.DIG_ZONE;
    const horizDist = distance2D(
      { x: pos.x, y: pos.z },
      { x: center[0], y: center[2] }
    );
    return horizDist <= radius && pos.y <= maxHeight && pos.y >= -0.3;
  }

  isInsideUnloadZone(pos) {
    const { center, radius, minHeight } = SITE_ZONES.UNLOAD_ZONE;
    const horizDist = distance2D(
      { x: pos.x, y: pos.z },
      { x: center[0], y: center[2] }
    );
    return horizDist <= radius && pos.y >= minHeight;
  }

  update(bucketWorldPos, isBucketClosed) {
    const inDigZone = this.isInsideDigZone(bucketWorldPos);
    const inUnloadZone = this.isInsideUnloadZone(bucketWorldPos);

    const store = useGameStore.getState();

    // Update reactive zone flags only on state transition to avoid re-renders
    if (inDigZone !== this.lastInDigZone || inUnloadZone !== this.lastInUnloadZone) {
      this.lastInDigZone = inDigZone;
      this.lastInUnloadZone = inUnloadZone;
      store.setZoneStatus(inDigZone, inUnloadZone);
    }

    // Digging: bucket is inside dig zone and transitions from open -> closed (or held closed while empty)
    if (inDigZone && isBucketClosed && store.bucketLoad === 0) {
      store.recordDig();
    }

    // Unloading: bucket is above dump truck unload zone and transitions to open (pinch released)
    if (inUnloadZone && !isBucketClosed && store.bucketLoad > 0) {
      store.recordUnload();
    }

    this.wasBucketClosed = isBucketClosed;
  }
}
