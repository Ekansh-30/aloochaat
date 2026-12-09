import { forwardRef } from 'react';
import { getPixelTextures } from '../textures/PixelTextures';

/**
 * Articulated stepped curved Boom arm attached to upper body pivot [0.15, 0.58, 0.62].
 * Reaches tip pivot [0, 0.85, 2.70] while maintaining exact mechanical kinematics.
 */
export const Boom = forwardRef(function Boom({ children }, ref) {
  const textures = getPixelTextures();

  return (
    <group ref={ref} name="ExcavatorBoom" position={[0.15, 0.58, 0.62]}>
      {/* Lower Boom Base Pivot & Ascending Arm */}
      <mesh position={[0, 0.42, 0.72]} rotation={[-0.58, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 0.42, 1.65]} />
        <meshStandardMaterial
          map={textures?.yellowSteel || null}
          color="#FFC928"
          roughness={0.36}
          metalness={0.18}
        />
      </mesh>

      {/* Upper Curved Boom Elbow & Stick Reach to [0, 0.85, 2.70] */}
      <mesh position={[0, 0.85, 1.98]} rotation={[0.02, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.36, 1.56]} />
        <meshStandardMaterial
          map={textures?.yellowSteel || null}
          color="#FFC928"
          roughness={0.36}
          metalness={0.18}
        />
      </mesh>

      {/* Boom Top Orange/Black Reinforcement Spine */}
      <mesh position={[0, 0.63, 0.72]} rotation={[-0.58, 0, 0]} castShadow>
        <boxGeometry args={[0.22, 0.07, 1.42]} />
        <meshStandardMaterial color="#FF8A00" roughness={0.42} />
      </mesh>
      <mesh position={[0, 1.05, 1.98]} castShadow>
        <boxGeometry args={[0.2, 0.06, 1.38]} />
        <meshStandardMaterial color="#FF8A00" roughness={0.42} />
      </mesh>

      {/* Dark Steel Elbow Gusset Plates */}
      <mesh position={[0, 0.82, 1.35]} castShadow>
        <boxGeometry args={[0.35, 0.46, 0.36]} />
        <meshStandardMaterial color="#2B2421" roughness={0.5} metalness={0.55} />
      </mesh>

      {/* Hydraulic Lift Cylinders (Twin) + Chrome Rods */}
      {[-0.14, 0.14].map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          <mesh position={[0, 0.04, 0.7]} rotation={[0.62, 0, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.065, 1.15, 10]} />
            <meshStandardMaterial color="#2B2421" roughness={0.42} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0.32, 1.08]} rotation={[0.62, 0, 0]}>
            <cylinderGeometry args={[0.036, 0.036, 0.82, 10]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.18} metalness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Hydraulic Cylinder Mounted Above Boom for Dipper */}
      <mesh position={[0, 1.04, 1.32]} rotation={[0.14, 0, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.075, 1.05, 10]} />
        <meshStandardMaterial color="#2B2421" roughness={0.42} metalness={0.62} />
      </mesh>
      <mesh position={[0, 1.12, 2.02]} rotation={[0.14, 0, 0]}>
        <cylinderGeometry args={[0.042, 0.042, 0.78, 10]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.18} metalness={0.85} />
      </mesh>

      {/* Heavy Boom Tip Pivot Pin */}
      <mesh position={[0, 0.85, 2.7]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.42, 12]} />
        <meshStandardMaterial color="#241A16" roughness={0.4} metalness={0.7} />
      </mesh>

      {children}
    </group>
  );
});
