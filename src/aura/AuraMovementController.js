import * as THREE from 'three';
import { SITE_ZONES } from '../game/gameplay/GameConstants';
import { AURA_STATES, getExpressionForState } from './AuraExpressions';

const WAYPOINTS = {
  IDLE: new THREE.Vector3(-1.85, 2.35, -1.15),
  EXCAVATOR: new THREE.Vector3(1.85, 2.35, -0.95),
  DIG_ZONE: new THREE.Vector3(-2.45, 2.25, 0.75),
  UNLOAD_ZONE: new THREE.Vector3(2.25, 2.6, 0.75),
  DUMP_TRUCK: new THREE.Vector3(2.25, 2.6, 0.75),
  MISSION_COMPLETE: new THREE.Vector3(0.0, 2.85, -0.8),
};

const LOOK_TARGETS = {
  IDLE: new THREE.Vector3(0, 1.2, 0.5),
  EXCAVATOR: new THREE.Vector3(0, 1.3, 0.5),
  DIG_ZONE: new THREE.Vector3(...SITE_ZONES.DIG_ZONE.center),
  UNLOAD_ZONE: new THREE.Vector3(...SITE_ZONES.DUMP_TRUCK.position),
  DUMP_TRUCK: new THREE.Vector3(...SITE_ZONES.DUMP_TRUCK.position),
  MISSION_COMPLETE: new THREE.Vector3(0, 1.5, 4.0),
};

const AVOID_OBSTACLES = [
  { x: 0, z: 0, radius: 1.55 },
  { x: SITE_ZONES.DIG_ZONE.center[0], z: SITE_ZONES.DIG_ZONE.center[2], radius: 1.35 },
  { x: SITE_ZONES.DUMP_TRUCK.position[0], z: SITE_ZONES.DUMP_TRUCK.position[2], radius: 1.55 },
];

export class AuraMovementController {
  constructor() {
    this.position = WAYPOINTS.IDLE.clone();
    this.targetPos = WAYPOINTS.IDLE.clone();
    this.lookPos = LOOK_TARGETS.IDLE.clone();
    this.yaw = 0.35;
    this.time = 0;
  }

  update(delta, targetZone, auraState, cameraPos) {
    const dt = Math.min(delta, 0.05);
    this.time += dt;

    const expr = getExpressionForState(auraState);
    const waypoint = WAYPOINTS[targetZone] || WAYPOINTS.IDLE;
    this.targetPos.copy(waypoint);

    const moveFactor = 1 - Math.exp(-3.4 * dt);
    this.position.lerp(this.targetPos, moveFactor);

    for (const obs of AVOID_OBSTACLES) {
      const dx = this.position.x - obs.x;
      const dz = this.position.z - obs.z;
      const distSq = dx * dx + dz * dz;
      const minR = obs.radius;
      if (distSq < minR * minR && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const push = (minR - dist) * 0.65;
        this.position.x += (dx / dist) * push;
        this.position.z += (dz / dist) * push;
      }
    }

    if (this.position.z > 2.3) {
      this.position.z = THREE.MathUtils.lerp(this.position.z, 2.3, 0.25);
    }

    const hoverOffset = Math.sin(this.time * expr.hoverSpeed) * expr.hoverAmplitude;
    const idleSwayX =
      auraState === AURA_STATES.IDLE ? Math.sin(this.time * 0.75) * 0.16 : 0;

    if (auraState === AURA_STATES.LISTENING && cameraPos) {
      this.lookPos.copy(cameraPos);
    } else {
      const baseLook = LOOK_TARGETS[targetZone] || LOOK_TARGETS.IDLE;
      this.lookPos.copy(baseLook);
      if (auraState === AURA_STATES.IDLE) {
        this.lookPos.x += Math.sin(this.time * 0.55) * 0.65;
      }
    }

    const desiredYaw = Math.atan2(
      this.lookPos.x - this.position.x,
      this.lookPos.z - this.position.z
    );

    let yawDiff = desiredYaw - this.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.yaw += yawDiff * (1 - Math.exp(-5.5 * dt));

    return {
      x: this.position.x + idleSwayX,
      y: this.position.y + hoverOffset,
      z: this.position.z,
      yaw: this.yaw,
    };
  }
}
