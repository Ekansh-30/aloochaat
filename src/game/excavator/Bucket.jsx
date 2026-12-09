import { forwardRef } from 'react';
import { getPixelTextures } from '../textures/PixelTextures';

/**
 * Articulated Voxel-Style Excavator Bucket with steel ribs, cutting teeth,
 * and multi-chunk soil load visualization (0% / 25% / 50% / 75% / 100%).
 */
export const Bucket = forwardRef(function Bucket({ bucketTipRef, bucketFill = 0 }, ref) {
  const textures = getPixelTextures();

  return (
    <group ref={ref} name="ExcavatorBucket" position={[0, -1.85, 0]}>
      {/* Upper Bucket Mount Ear Brackets */}
      {[-0.18, 0.18].map((x, idx) => (
        <mesh key={idx} position={[x, -0.02, -0.08]} castShadow>
          <boxGeometry args={[0.08, 0.24, 0.24]} />
          <meshStandardMaterial color="#2B2421" roughness={0.5} metalness={0.55} />
        </mesh>
      ))}

      {/* Back Plate */}
      <mesh position={[0, -0.22, -0.2]} rotation={[0.34, 0, 0]} castShadow>
        <boxGeometry args={[0.78, 0.52, 0.09]} />
        <meshStandardMaterial color="#362C29" roughness={0.52} metalness={0.5} />
      </mesh>

      {/* Outer Reinforcement Wear Strips */}
      {[-0.22, 0, 0.22].map((x, idx) => (
        <mesh key={idx} position={[x, -0.24, -0.26]} rotation={[0.34, 0, 0]} castShadow>
          <boxGeometry args={[0.08, 0.44, 0.05]} />
          <meshStandardMaterial color="#1E1816" roughness={0.55} metalness={0.6} />
        </mesh>
      ))}

      {/* Bottom Scoop Plate */}
      <mesh position={[0, -0.45, 0.08]} rotation={[-0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.78, 0.09, 0.6]} />
        <meshStandardMaterial color="#362C29" roughness={0.52} metalness={0.5} />
      </mesh>

      {/* Side Cheek Plates */}
      <mesh position={[-0.36, -0.26, 0.02]} castShadow>
        <boxGeometry args={[0.08, 0.48, 0.56]} />
        <meshStandardMaterial color="#241D1B" roughness={0.5} metalness={0.55} />
      </mesh>
      <mesh position={[0.36, -0.26, 0.02]} castShadow>
        <boxGeometry args={[0.08, 0.48, 0.56]} />
        <meshStandardMaterial color="#241D1B" roughness={0.5} metalness={0.55} />
      </mesh>

      {/* Sharp Yellow Cutting Edge & Digging Teeth */}
      <mesh position={[0, -0.48, 0.34]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.76, 0.07, 0.1]} />
        <meshStandardMaterial color="#4B3E39" roughness={0.45} metalness={0.6} />
      </mesh>
      {[-0.26, -0.09, 0.09, 0.26].map((x, i) => (
        <mesh key={i} position={[x, -0.49, 0.44]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.08, 0.07, 0.18]} />
          <meshStandardMaterial color="#FFC928" roughness={0.32} metalness={0.45} />
        </mesh>
      ))}

      {/* Progressive Voxel Soil Inside Bucket (25% / 50% / 75% / 100%) */}
      {bucketFill >= 25 && (
        <mesh position={[-0.11, -0.34, 0.02]} castShadow>
          <boxGeometry args={[0.36, 0.2, 0.36]} />
          <meshStandardMaterial
            map={textures?.soil || null}
            bumpMap={textures?.soilBump || null}
            bumpScale={0.03}
            color="#A05D2F"
            roughness={0.94}
          />
        </mesh>
      )}
      {bucketFill >= 50 && (
        <mesh position={[0.12, -0.31, 0.07]} castShadow>
          <boxGeometry args={[0.36, 0.24, 0.36]} />
          <meshStandardMaterial
            map={textures?.soil || null}
            bumpMap={textures?.soilBump || null}
            bumpScale={0.03}
            color="#8D4E25"
            roughness={0.94}
          />
        </mesh>
      )}
      {bucketFill >= 75 && (
        <mesh position={[0, -0.22, 0.04]} castShadow>
          <boxGeometry args={[0.48, 0.24, 0.38]} />
          <meshStandardMaterial
            map={textures?.soil || null}
            bumpMap={textures?.soilBump || null}
            bumpScale={0.03}
            color="#B36B39"
            roughness={0.94}
          />
        </mesh>
      )}
      {bucketFill >= 100 && (
        <mesh position={[0, -0.1, 0.05]} castShadow>
          <boxGeometry args={[0.36, 0.18, 0.3]} />
          <meshStandardMaterial
            map={textures?.soil || null}
            bumpMap={textures?.soilBump || null}
            bumpScale={0.03}
            color="#C47842"
            roughness={0.94}
          />
        </mesh>
      )}

      {/* World-space tracking anchor at bucket scoop tip */}
      <group ref={bucketTipRef} position={[0, -0.4, 0.2]} />
    </group>
  );
});
