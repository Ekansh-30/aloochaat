import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { SITE_ZONES } from '../gameplay/GameConstants';

function SoilPile({ position, highlighted }) {
  return (
    <group position={[position[0], 0, position[2]]}>
      {/* Main Soil Mound */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.65, 1.15, 14]} />
        <meshStandardMaterial color="#6b4423" roughness={0.95} />
      </mesh>
      <mesh position={[-0.65, 0.22, 0.45]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial color="#5c3a1e" roughness={0.95} />
      </mesh>
      <mesh position={[0.65, 0.25, -0.35]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.68, 1]} />
        <meshStandardMaterial color="#754c29" roughness={0.95} />
      </mesh>

      {/* Dig Zone Target Ring */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.75, 2.05, 36]} />
        <meshBasicMaterial
          color={highlighted ? '#22c55e' : '#F5B800'}
          transparent
          opacity={highlighted ? 0.85 : 0.4}
        />
      </mesh>
    </group>
  );
}

function DumpTruck({ position, rotationY, fillRatio, highlighted }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Chassis */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.3, 3.8]} />
        <meshStandardMaterial color="#1f2328" roughness={0.7} metalness={0.4} />
      </mesh>

      {/* Truck Cab (Front -Z) */}
      <mesh position={[0, 1.1, -1.25]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 1.15, 1.1]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.45} metalness={0.2} />
      </mesh>
      {/* Cab Windshield */}
      <mesh position={[0, 1.25, -1.81]}>
        <boxGeometry args={[1.4, 0.55, 0.04]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.15} metalness={0.8} />
      </mesh>

      {/* Dump Bed (Rear +Z) */}
      <group position={[0, 0.95, 0.55]}>
        {/* Bed Floor */}
        <mesh position={[0, -0.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.85, 0.14, 2.3]} />
          <meshStandardMaterial color="#F5B800" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Left Wall */}
        <mesh position={[-0.86, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.8, 2.3]} />
          <meshStandardMaterial color="#d99b00" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Right Wall */}
        <mesh position={[0.86, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.8, 2.3]} />
          <meshStandardMaterial color="#d99b00" roughness={0.5} metalness={0.3} />
        </mesh>
        {/* Front & Tailgate Walls */}
        <mesh position={[0, 0.12, -1.08]} castShadow>
          <boxGeometry args={[1.7, 0.8, 0.14]} />
          <meshStandardMaterial color="#d99b00" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.06, 1.08]} castShadow>
          <boxGeometry args={[1.7, 0.68, 0.14]} />
          <meshStandardMaterial color="#d99b00" roughness={0.5} />
        </mesh>

        {/* Accumulated Soil Inside Dump Bed */}
        {fillRatio > 0 && (
          <mesh
            position={[0, -0.18 + fillRatio * 0.25, 0]}
            scale={[1, Math.max(0.2, fillRatio), 1]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[1.52, 0.55, 1.95]} />
            <meshStandardMaterial color="#6b4423" roughness={0.95} />
          </mesh>
        )}
      </group>

      {/* 6 Heavy Wheels */}
      {[-0.9, 0.9].map((x) =>
        [-1.25, 0.35, 1.25].map((z, idx) => (
          <mesh
            key={`${x}-${idx}`}
            position={[x, 0.36, z]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.36, 0.36, 0.28, 16]} />
            <meshStandardMaterial color="#111317" roughness={0.85} />
          </mesh>
        ))
      )}

      {/* Unload Zone Hover Target Ring */}
      <mesh position={[-0.3, 1.55, 0.45]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.15, 1.38, 32]} />
        <meshBasicMaterial
          color={highlighted ? '#22c55e' : '#38bdf8'}
          transparent
          opacity={highlighted ? 0.9 : 0.45}
        />
      </mesh>
    </group>
  );
}

function SafetyBarrier({ position, rotationY = 0 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.7, 0.35]} />
        <meshStandardMaterial color="#ea580c" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[2.22, 0.16, 0.37]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>
    </group>
  );
}

function SafetyCone({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.28, 0]} castShadow>
        <coneGeometry args={[0.18, 0.55, 12]} />
        <meshStandardMaterial color="#f97316" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[0.4, 0.06, 0.4]} />
        <meshStandardMaterial color="#1f2328" roughness={0.8} />
      </mesh>
    </group>
  );
}

export function ConstructionSite({ previewMode = false }) {
  const inDigZone = useGameStore((s) => s.inDigZone);
  const inUnloadZone = useGameStore((s) => s.inUnloadZone);
  const missionProgress = useGameStore((s) => s.missionProgress);
  const targetLoads = useGameStore((s) => s.mission.targetLoads);

  const fillRatio = Math.min(1, missionProgress / Math.max(1, targetLoads));

  return (
    <group name="ConstructionSite">
      {/* Main Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[55, 55]} />
        <meshStandardMaterial color="#3b3630" roughness={0.95} />
      </mesh>

      {/* Work Pad Apron */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 1.5]} receiveShadow>
        <circleGeometry args={[7.2, 48]} />
        <meshStandardMaterial color="#4b443c" roughness={0.92} />
      </mesh>

      {/* Left Soil Pile (Digging Zone) */}
      <SoilPile
        position={SITE_ZONES.DIG_ZONE.center}
        highlighted={!previewMode && inDigZone}
      />

      {/* Right Dump Truck (Unloading Zone) */}
      <DumpTruck
        position={SITE_ZONES.DUMP_TRUCK.position}
        rotationY={SITE_ZONES.DUMP_TRUCK.rotationY}
        fillRatio={previewMode ? 0.4 : fillRatio}
        highlighted={!previewMode && inUnloadZone}
      />

      {/* Perimeter Construction Barriers & Cones */}
      <SafetyBarrier position={[-5.8, 0, -2.5]} rotationY={0.4} />
      <SafetyBarrier position={[0, 0, -4.5]} rotationY={0} />
      <SafetyBarrier position={[5.8, 0, -2.5]} rotationY={-0.4} />

      <SafetyCone position={[-5.5, 0, 5.2]} />
      <SafetyCone position={[-1.8, 0, 5.8]} />
      <SafetyCone position={[2.2, 0, 5.6]} />
      <SafetyCone position={[6.2, 0, 4.5]} />
    </group>
  );
}
