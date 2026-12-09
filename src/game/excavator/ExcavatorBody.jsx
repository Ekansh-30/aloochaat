import React from 'react';

/**
 * Undercarriage (tracks + base) and rotating upper cab/engine housing.
 */
export function ExcavatorTracks() {
  return (
    <group name="ExcavatorTracks">
      {/* Left Track */}
      <mesh position={[-0.95, 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.56, 2.7]} />
        <meshStandardMaterial color="#1f2328" roughness={0.85} metalness={0.25} />
      </mesh>
      {/* Right Track */}
      <mesh position={[0.95, 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.56, 2.7]} />
        <meshStandardMaterial color="#1f2328" roughness={0.85} metalness={0.25} />
      </mesh>
      {/* Track Rollers / Drive Sprockets */}
      {[-0.95, 0.95].map((x) =>
        [-1.15, 0, 1.15].map((z, idx) => (
          <mesh
            key={`${x}-${idx}`}
            position={[x, 0.28, z]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.26, 0.26, 0.52, 16]} />
            <meshStandardMaterial color="#374151" roughness={0.6} metalness={0.6} />
          </mesh>
        ))
      )}
      {/* Center Cross Frame & Slew Ring */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.32, 1.6]} />
        <meshStandardMaterial color="#2c323b" roughness={0.7} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.58, 0]} castShadow>
        <cylinderGeometry args={[0.68, 0.72, 0.18, 24]} />
        <meshStandardMaterial color="#111317" roughness={0.5} metalness={0.7} />
      </mesh>
    </group>
  );
}

export function ExcavatorBody({ children }) {
  return (
    <group name="ExcavatorUpperBody" position={[0, 0.72, 0]}>
      {/* Main Yellow Chassis Deck */}
      <mesh position={[0, 0.25, -0.25]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 0.45, 2.35]} />
        <meshStandardMaterial color="#F5B800" roughness={0.42} metalness={0.2} />
      </mesh>

      {/* Rear Counterweight */}
      <mesh position={[0, 0.58, -1.15]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.65, 0.65]} />
        <meshStandardMaterial color="#1e2228" roughness={0.6} metalness={0.35} />
      </mesh>
      {/* Yellow Rear Stripe */}
      <mesh position={[0, 0.6, -1.49]} castShadow>
        <boxGeometry args={[1.6, 0.22, 0.04]} />
        <meshStandardMaterial color="#F5B800" roughness={0.4} />
      </mesh>

      {/* Engine Hood */}
      <mesh position={[0.35, 0.72, -0.45]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.58, 1.25]} />
        <meshStandardMaterial color="#F5B800" roughness={0.45} metalness={0.2} />
      </mesh>

      {/* Exhaust Pipe */}
      <mesh position={[0.62, 1.22, -0.78]} castShadow>
        <cylinderGeometry args={[0.06, 0.07, 0.5, 12]} />
        <meshStandardMaterial color="#2c323b" roughness={0.4} metalness={0.8} />
      </mesh>

      {/* Operator Cab (Left Side) */}
      <group position={[-0.45, 0.95, 0.15]}>
        {/* Cab Frame */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.92, 1.15, 1.18]} />
          <meshStandardMaterial color="#232830" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* Cab Roof */}
        <mesh position={[0, 0.6, 0]} castShadow>
          <boxGeometry args={[0.98, 0.1, 1.24]} />
          <meshStandardMaterial color="#F5B800" roughness={0.4} />
        </mesh>
        {/* Tinted Front & Side Windows */}
        <mesh position={[0, 0.08, 0.6]}>
          <boxGeometry args={[0.78, 0.85, 0.03]} />
          <meshStandardMaterial
            color="#38bdf8"
            roughness={0.15}
            metalness={0.8}
            transparent
            opacity={0.45}
          />
        </mesh>
        <mesh position={[-0.47, 0.1, 0]}>
          <boxGeometry args={[0.03, 0.78, 0.96]} />
          <meshStandardMaterial
            color="#38bdf8"
            roughness={0.15}
            metalness={0.8}
            transparent
            opacity={0.4}
          />
        </mesh>
      </group>

      {/* Boom Mount Bracket */}
      <mesh position={[0.15, 0.48, 0.52]} castShadow>
        <boxGeometry args={[0.42, 0.48, 0.55]} />
        <meshStandardMaterial color="#2c323b" roughness={0.5} metalness={0.6} />
      </mesh>

      {children}
    </group>
  );
}
