import { forwardRef } from 'react';
import { getPixelTextures } from '../textures/PixelTextures';

/**
 * Secondary Dipper (stick) arm attached to the Boom tip [0, 0.85, 2.70].
 * Extends 1.85m down along -Y to the Bucket pivot.
 */
export const Dipper = forwardRef(function Dipper({ children }, ref) {
  const textures = getPixelTextures();

  return (
    <group ref={ref} name="ExcavatorDipper" position={[0, 0.85, 2.7]}>
      {/* Upper Dipper Collar & Heavy Boss */}
      <mesh position={[0, 0.18, 0]} castShadow>
        <boxGeometry args={[0.3, 0.42, 0.34]} />
        <meshStandardMaterial color="#2B2421" roughness={0.5} metalness={0.55} />
      </mesh>

      {/* Main Dipper Arm Beam */}
      <mesh position={[0, -0.92, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.25, 1.92, 0.3]} />
        <meshStandardMaterial
          map={textures?.yellowSteel || null}
          color="#FFB014"
          roughness={0.36}
          metalness={0.18}
        />
      </mesh>

      {/* Dark Reinforcement Rib Along Front of Dipper */}
      <mesh position={[0, -0.92, 0.155]} castShadow>
        <boxGeometry args={[0.18, 1.65, 0.04]} />
        <meshStandardMaterial color="#2B2421" roughness={0.55} />
      </mesh>

      {/* Dipper Hydraulic Cylinder & Chrome Piston for Bucket Curl */}
      <mesh position={[0, -0.46, -0.24]} rotation={[0.08, 0, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.07, 1.08, 10]} />
        <meshStandardMaterial color="#2B2421" roughness={0.4} metalness={0.65} />
      </mesh>
      <mesh position={[0, -1.1, -0.19]} rotation={[0.08, 0, 0]}>
        <cylinderGeometry args={[0.038, 0.038, 0.75, 10]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.18} metalness={0.85} />
      </mesh>

      {/* Bucket H-Linkage Bar */}
      <mesh position={[0, -1.62, -0.12]} rotation={[0.45, 0, 0]} castShadow>
        <boxGeometry args={[0.26, 0.38, 0.08]} />
        <meshStandardMaterial color="#382F2B" roughness={0.5} metalness={0.55} />
      </mesh>

      {/* Bucket Pivot Pin */}
      <mesh position={[0, -1.85, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.11, 0.11, 0.36, 12]} />
        <meshStandardMaterial color="#241A16" roughness={0.4} metalness={0.7} />
      </mesh>

      {children}
    </group>
  );
});
