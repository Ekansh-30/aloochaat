import React, { forwardRef } from 'react';

/**
 * Primary Boom arm attached to the upper body pivot.
 * Extends along +Z; negative X rotation raises the boom.
 */
export const Boom = forwardRef(function Boom({ children }, ref) {
  return (
    <group ref={ref} name="ExcavatorBoom" position={[0.15, 0.62, 0.62]}>
      {/* Main Boom Beam */}
      <mesh position={[0, 0.25, 1.35]} rotation={[-0.18, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.34, 2.85]} />
        <meshStandardMaterial color="#F5B800" roughness={0.42} metalness={0.22} />
      </mesh>

      {/* Hydraulic Cylinder (Boom Lift) */}
      <mesh position={[0, -0.15, 0.75]} rotation={[0.35, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 1.35, 12]} />
        <meshStandardMaterial color="#1f2328" roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.05, 1.15]} rotation={[0.35, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.9, 12]} />
        <meshStandardMaterial color="#d1d5db" roughness={0.2} metalness={0.9} />
      </mesh>

      {/* Boom Tip Pivot Pin */}
      <mesh position={[0, 0.48, 2.72]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.11, 0.11, 0.38, 16]} />
        <meshStandardMaterial color="#2c323b" roughness={0.4} metalness={0.7} />
      </mesh>

      {children}
    </group>
  );
});
