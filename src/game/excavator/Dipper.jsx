import React, { forwardRef } from 'react';

/**
 * Secondary Dipper (stick) arm attached to the end of the Boom.
 * Hangs downward along -Y; positive/negative X rotation swings the stick.
 */
export const Dipper = forwardRef(function Dipper({ children }, ref) {
  return (
    <group ref={ref} name="ExcavatorDipper" position={[0, 0.48, 2.72]}>
      {/* Dipper Arm */}
      <mesh position={[0, -1.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.22, 2.15, 0.26]} />
        <meshStandardMaterial color="#F5B800" roughness={0.42} metalness={0.22} />
      </mesh>

      {/* Dipper Hydraulic Cylinder */}
      <mesh position={[0, -0.45, -0.22]} rotation={[0.15, 0, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.06, 1.1, 12]} />
        <meshStandardMaterial color="#1f2328" roughness={0.4} metalness={0.7} />
      </mesh>

      {/* Bucket Pivot Pin */}
      <mesh position={[0, -2.08, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 0.32, 16]} />
        <meshStandardMaterial color="#2c323b" roughness={0.4} metalness={0.7} />
      </mesh>

      {children}
    </group>
  );
});
