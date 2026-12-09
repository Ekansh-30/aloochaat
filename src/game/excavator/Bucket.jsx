import React, { forwardRef } from 'react';

/**
 * Articulated Excavator Bucket with teeth and dynamic soil load mesh.
 */
export const Bucket = forwardRef(function Bucket({ bucketTipRef, hasSoil }, ref) {
  return (
    <group ref={ref} name="ExcavatorBucket" position={[0, -2.08, 0]}>
      {/* Back Plate */}
      <mesh position={[0, -0.22, -0.18]} rotation={[0.35, 0, 0]} castShadow>
        <boxGeometry args={[0.68, 0.48, 0.08]} />
        <meshStandardMaterial color="#2c323b" roughness={0.55} metalness={0.65} />
      </mesh>

      {/* Bottom Scoop Plate */}
      <mesh position={[0, -0.44, 0.08]} rotation={[-0.2, 0, 0]} castShadow>
        <boxGeometry args={[0.68, 0.08, 0.56]} />
        <meshStandardMaterial color="#2c323b" roughness={0.55} metalness={0.65} />
      </mesh>

      {/* Left & Right Side Cheek Plates */}
      <mesh position={[-0.32, -0.26, 0.02]} castShadow>
        <boxGeometry args={[0.06, 0.44, 0.52]} />
        <meshStandardMaterial color="#1f2328" roughness={0.5} metalness={0.65} />
      </mesh>
      <mesh position={[0.32, -0.26, 0.02]} castShadow>
        <boxGeometry args={[0.06, 0.44, 0.52]} />
        <meshStandardMaterial color="#1f2328" roughness={0.5} metalness={0.65} />
      </mesh>

      {/* Bucket Cutting Teeth */}
      {[-0.24, -0.08, 0.08, 0.24].map((x, i) => (
        <mesh key={i} position={[x, -0.48, 0.39]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.07, 0.06, 0.16]} />
          <meshStandardMaterial color="#F5B800" roughness={0.35} metalness={0.7} />
        </mesh>
      ))}

      {/* Visible Collected Soil Inside Bucket */}
      {hasSoil && (
        <mesh position={[0, -0.25, 0.06]} castShadow>
          <dodecahedronGeometry args={[0.28, 1]} />
          <meshStandardMaterial color="#6b4423" roughness={0.95} metalness={0.05} />
        </mesh>
      )}

      {/* World-space tracking anchor at bucket center/teeth for DiggingSystem */}
      <group ref={bucketTipRef} position={[0, -0.42, 0.22]} />
    </group>
  );
});
