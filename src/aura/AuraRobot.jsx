import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AURA_STATES, getExpressionForState } from './AuraExpressions';
import { AuraMovementController } from './AuraMovementController';
import { auraLiveChannel, useAuraStore } from './auraStore';

/**
 * Enhanced 3D Floating Companion Avatar for AURA 2.0 inside the Construction Site.
 * Features a voxel-arcade construction helmet, expressive glowing visor eyes,
 * orbiting holographic aura rings, voice-reactive energy core, and active automation glow.
 */
export function AuraRobot() {
  const rootRef = useRef();
  const outerRingRef = useRef();
  const innerRingRef = useRef();
  const leftEyeRef = useRef();
  const rightEyeRef = useRef();
  const coreLightRef = useRef();
  const thrusterRef = useRef();
  const beamRef = useRef();

  const { camera } = useThree();
  const controller = useMemo(() => new AuraMovementController(), []);
  const auraState = useAuraStore((s) => s.auraState);
  const expr = getExpressionForState(auraState);

  const eyeColorObj = useMemo(() => new THREE.Color(expr.eyeColor), [expr.eyeColor]);
  const auraColorObj = useMemo(() => new THREE.Color(expr.auraColor), [expr.auraColor]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const pose = controller.update(
      delta,
      auraLiveChannel.targetZone,
      useAuraStore.getState().auraState,
      camera.position
    );

    auraLiveChannel.robotPosition = [pose.x, pose.y, pose.z];

    if (rootRef.current) {
      rootRef.current.position.set(pose.x, pose.y, pose.z);
      rootRef.current.rotation.y = pose.yaw;
      // Subtle banking tilt while moving or celebrating
      rootRef.current.rotation.z = Math.sin(t * 2.1) * 0.05;
    }

    const micBoost = 1 + auraLiveChannel.micLevel * 0.45;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * expr.ringSpeed;
      outerRingRef.current.rotation.x = Math.PI * 0.5 + Math.sin(t * 1.7) * 0.25;
      outerRingRef.current.scale.setScalar(micBoost);
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y -= delta * expr.ringSpeed * 1.4;
      innerRingRef.current.rotation.x = Math.PI * 0.35 + Math.cos(t * 2.0) * 0.22;
    }

    // Natural blinking + state-driven expressive eye scale
    const blinkCycle = t % 4.2;
    const blinkFactor = blinkCycle > 4.08 ? 0.12 : 1.0;
    const eyeSy = expr.eyeScaleY * blinkFactor * (1 + auraLiveChannel.micLevel * 0.25);
    if (leftEyeRef.current) leftEyeRef.current.scale.y = eyeSy;
    if (rightEyeRef.current) rightEyeRef.current.scale.y = eyeSy;

    if (coreLightRef.current) {
      coreLightRef.current.intensity = (1.1 + Math.sin(t * 5) * 0.25) * micBoost;
    }

    if (thrusterRef.current) {
      const thScale = 0.85 + Math.sin(t * 16) * 0.18 + auraLiveChannel.micLevel * 0.3;
      thrusterRef.current.scale.set(1, thScale, 1);
    }

    // Holographic scan beam active when AURA is automating dig/unload
    if (beamRef.current) {
      const isAuto = Boolean(auraLiveChannel.autoTask) || auraState === AURA_STATES.EXECUTING;
      beamRef.current.visible = isAuto;
      if (isAuto) {
        beamRef.current.rotation.y = t * 2.6;
      }
    }
  });

  return (
    <group ref={rootRef} name="AuraCompanionAvatar" position={[-1.85, 2.35, -1.15]}>
      {/* Main Sleek Rounded-Voxel Chassis */}
      <mesh castShadow>
        <boxGeometry args={[0.74, 0.62, 0.58]} />
        <meshStandardMaterial color="#FFF0C5" roughness={0.28} metalness={0.25} />
      </mesh>

      {/* Side Ear Pods (Construction Orange & Dark Trim) */}
      {[-0.41, 0.41].map((x) => (
        <group key={x} position={[x, 0.02, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.1, 0.28, 0.28]} />
            <meshStandardMaterial color="#FF8A00" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[x > 0 ? 0.06 : -0.06, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.04, 12]} />
            <meshStandardMaterial
              color={auraColorObj}
              emissive={auraColorObj}
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>
      ))}

      {/* Dark Glass Front Visor */}
      <mesh position={[0, 0.01, 0.295]}>
        <boxGeometry args={[0.62, 0.4, 0.04]} />
        <meshStandardMaterial color="#18120F" roughness={0.12} metalness={0.7} />
      </mesh>

      {/* Expressive Glowing LED Eyes */}
      <mesh ref={leftEyeRef} position={[-0.14, 0.04, 0.322]}>
        <boxGeometry args={[0.13, 0.14, 0.02]} />
        <meshStandardMaterial
          color={eyeColorObj}
          emissive={eyeColorObj}
          emissiveIntensity={expr.emissiveIntensity}
        />
      </mesh>
      <mesh ref={rightEyeRef} position={[0.14, 0.04, 0.322]}>
        <boxGeometry args={[0.13, 0.14, 0.02]} />
        <meshStandardMaterial
          color={eyeColorObj}
          emissive={eyeColorObj}
          emissiveIntensity={expr.emissiveIntensity}
        />
      </mesh>

      {/* Happy Voice Bar / Smile LED */}
      <mesh position={[0, -0.1, 0.322]}>
        <boxGeometry args={[0.18, 0.04, 0.02]} />
        <meshStandardMaterial
          color={eyeColorObj}
          emissive={eyeColorObj}
          emissiveIntensity={expr.emissiveIntensity * 0.9}
        />
      </mesh>

      {/* Iconic Mini Yellow Construction Hard Hat! */}
      <group position={[0, 0.34, 0.02]}>
        <mesh castShadow>
          <boxGeometry args={[0.78, 0.18, 0.64]} />
          <meshStandardMaterial color="#FFC928" roughness={0.32} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.11, -0.02]} castShadow>
          <boxGeometry args={[0.56, 0.12, 0.5]} />
          <meshStandardMaterial color="#FFE055" roughness={0.32} />
        </mesh>
        {/* Front Visor Brim */}
        <mesh position={[0, -0.06, 0.38]} castShadow>
          <boxGeometry args={[0.72, 0.06, 0.18]} />
          <meshStandardMaterial color="#FF8A00" roughness={0.38} />
        </mesh>
        {/* Top Glowing Antenna Beacon */}
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.18, 8]} />
          <meshStandardMaterial color="#50301F" metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <sphereGeometry args={[0.065, 10, 10]} />
          <meshStandardMaterial
            color={auraColorObj}
            emissive={auraColorObj}
            emissiveIntensity={2.2}
          />
        </mesh>
      </group>

      {/* Floating Lower Hover Thruster */}
      <group position={[0, -0.39, 0]}>
        <mesh>
          <cylinderGeometry args={[0.2, 0.14, 0.16, 12]} />
          <meshStandardMaterial color="#3E2B23" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh ref={thrusterRef} position={[0, -0.18, 0]}>
          <coneGeometry args={[0.13, 0.32, 10]} />
          <meshBasicMaterial color={auraColorObj} transparent opacity={0.78} />
        </mesh>
      </group>

      {/* Orbiting Holographic Aura Rings */}
      <mesh ref={outerRingRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.68, 0.026, 8, 28]} />
        <meshBasicMaterial color={auraColorObj} transparent opacity={0.72} />
      </mesh>
      <mesh ref={innerRingRef} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[0.54, 0.018, 8, 24]} />
        <meshBasicMaterial color="#FFC928" transparent opacity={0.55} />
      </mesh>

      {/* Active Automation Downward Holo-Cone */}
      <mesh ref={beamRef} visible={false} position={[0, -1.15, 0]}>
        <coneGeometry args={[0.45, 1.45, 12, 1, true]} />
        <meshBasicMaterial
          color="#FFC928"
          transparent
          opacity={0.2}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Warm Local Glow Light */}
      <pointLight
        ref={coreLightRef}
        position={[0, 0, 0.45]}
        color={expr.auraColor}
        distance={4.5}
        intensity={1.1}
      />
    </group>
  );
}
