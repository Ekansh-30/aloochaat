import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { liveControlBuffer } from '../../store/controlStore';
import { useGameStore } from '../../store/gameStore';
import { GAME_STATES } from '../gameplay/GameConstants';
import { DiggingSystem } from '../mechanics/DiggingSystem';
import { Boom } from './Boom';
import { Bucket } from './Bucket';
import { Dipper } from './Dipper';
import { ExcavatorBody, ExcavatorTracks } from './ExcavatorBody';
import { ExcavatorController } from './ExcavatorController';

const _bucketWorldPos = new THREE.Vector3();

export function Excavator({ previewMode = false }) {
  const turretRef = useRef();
  const boomRef = useRef();
  const dipperRef = useRef();
  const bucketRef = useRef();
  const bucketTipRef = useRef();

  const controllerRef = useRef(new ExcavatorController());
  const diggingSystemRef = useRef(new DiggingSystem());

  const bucketLoad = useGameStore((s) => s.bucketLoad);

  useFrame((state, delta) => {
    if (previewMode) {
      // Gentle showcase animation on Home Screen
      const t = state.clock.elapsedTime;
      if (turretRef.current) turretRef.current.rotation.y = Math.sin(t * 0.45) * 0.45;
      if (boomRef.current) boomRef.current.rotation.x = -0.25 + Math.sin(t * 0.7) * 0.12;
      if (dipperRef.current) dipperRef.current.rotation.x = -0.3 + Math.cos(t * 0.7) * 0.12;
      if (bucketRef.current) bucketRef.current.rotation.x = Math.sin(t * 1.1) * 0.35;
      return;
    }

    const gameState = useGameStore.getState().gameState;
    const isPlaying = gameState === GAME_STATES.PLAYING;

    // Tick mission timer while playing
    if (isPlaying) {
      useGameStore.getState().tickTimer(delta);
    }

    // Update mechanical controller from high-frequency CV buffer
    const joints = controllerRef.current.update(liveControlBuffer, delta, isPlaying);

    if (turretRef.current) turretRef.current.rotation.y = joints.turretYaw;
    if (boomRef.current) boomRef.current.rotation.x = joints.boomPitch;
    if (dipperRef.current) dipperRef.current.rotation.x = joints.dipperPitch;
    if (bucketRef.current) bucketRef.current.rotation.x = joints.bucketPitch;

    // Evaluate digging / unloading zones using world-space bucket tip position
    if (isPlaying && bucketTipRef.current) {
      bucketTipRef.current.getWorldPosition(_bucketWorldPos);
      diggingSystemRef.current.update(_bucketWorldPos, joints.isBucketClosed);
    }
  });

  return (
    <group name="ExcavatorRoot" position={[0, 0, 0]}>
      <ExcavatorTracks />
      <group ref={turretRef} name="ExcavatorTurretPivot">
        <ExcavatorBody>
          <Boom ref={boomRef}>
            <Dipper ref={dipperRef}>
              <Bucket
                ref={bucketRef}
                bucketTipRef={bucketTipRef}
                hasSoil={bucketLoad > 0}
              />
            </Dipper>
          </Boom>
        </ExcavatorBody>
      </group>
    </group>
  );
}
