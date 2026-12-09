import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { liveEffectsBuffer } from '../../store/gameStore';
import { getPixelTextures } from '../textures/PixelTextures';

/**
 * Undercarriage (detailed crawler tracks + rollers + slew ring)
 * and rotating upper cab/engine housing with framed windows and interior seat.
 */
export function ExcavatorTracks() {
  return (
    <group name="ExcavatorTracks">
      {/* Left & Right Heavy Crawler Tracks */}
      {[-0.95, 0.95].map((x) => (
        <group key={x} position={[x, 0.28, 0]}>
          {/* Inner Track Chassis Frame */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.44, 2.74]} />
            <meshStandardMaterial color="#211B19" roughness={0.82} metalness={0.28} />
          </mesh>
          {/* Steel Track Side Guard Beam */}
          <mesh position={[x < 0 ? -0.18 : 0.18, -0.02, 0]} castShadow>
            <boxGeometry args={[0.2, 0.2, 2.1]} />
            <meshStandardMaterial color="#38302D" roughness={0.65} metalness={0.45} />
          </mesh>

          {/* Top & Bottom Crawler Track Shoe Cleats */}
          {[-1.12, -0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84, 1.12].map((z, i) => (
            <group key={i}>
              <mesh position={[0, 0.245, z]} castShadow>
                <boxGeometry args={[0.56, 0.06, 0.16]} />
                <meshStandardMaterial color="#171311" roughness={0.88} metalness={0.22} />
              </mesh>
              <mesh position={[0, -0.245, z]}>
                <boxGeometry args={[0.56, 0.06, 0.16]} />
                <meshStandardMaterial color="#171311" roughness={0.9} metalness={0.22} />
              </mesh>
            </group>
          ))}

          {/* Front & Rear End Wrap Cleats */}
          {[-0.14, 0.04].map((yOff, i) => (
            <group key={i}>
              <mesh position={[0, yOff, 1.39]}>
                <boxGeometry args={[0.55, 0.12, 0.06]} />
                <meshStandardMaterial color="#171311" roughness={0.88} />
              </mesh>
              <mesh position={[0, yOff, -1.39]}>
                <boxGeometry args={[0.55, 0.12, 0.06]} />
                <meshStandardMaterial color="#171311" roughness={0.88} />
              </mesh>
            </group>
          ))}

          {/* Large Front Idler & Rear Drive Sprocket */}
          {[-1.14, 1.14].map((z, idx) => (
            <group key={idx} position={[0, 0, z]} rotation={[0, 0, Math.PI / 2]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.26, 0.26, 0.56, 12]} />
                <meshStandardMaterial color="#2D2623" roughness={0.55} metalness={0.5} />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.16, 0.16, 0.58, 10]} />
                <meshStandardMaterial
                  color={idx === 0 ? '#FFC928' : '#94A3B8'}
                  roughness={0.38}
                  metalness={0.55}
                />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.07, 0.07, 0.6, 8]} />
                <meshStandardMaterial color="#241A16" roughness={0.4} metalness={0.7} />
              </mesh>
            </group>
          ))}

          {/* 4 Bottom Silver/Steel Track Rollers */}
          {[-0.68, -0.22, 0.22, 0.68].map((z, idx) => (
            <mesh
              key={idx}
              position={[0, -0.16, z]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.1, 0.1, 0.55, 10]} />
              <meshStandardMaterial color="#9CA3AF" roughness={0.42} metalness={0.62} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Center H-Frame Undercarriage & Slew Ring */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.48, 0.3, 1.65]} />
        <meshStandardMaterial color="#382B26" roughness={0.68} metalness={0.42} />
      </mesh>
      <mesh position={[0, 0.56, 0]} castShadow>
        <cylinderGeometry args={[0.7, 0.75, 0.18, 16]} />
        <meshStandardMaterial color="#241A16" roughness={0.45} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.62, 0.66, 0.06, 16]} />
        <meshStandardMaterial color="#94A3B8" roughness={0.35} metalness={0.75} />
      </mesh>
    </group>
  );
}

export function ExcavatorBody({ children, active = false }) {
  const beaconRef = useRef();
  const hornRingRef = useRef();
  const textures = getPixelTextures();

  useFrame((state, delta) => {
    if (beaconRef.current) {
      const pulse = active ? 0.65 + Math.sin(state.clock.elapsedTime * 7) * 0.55 : 0.25;
      beaconRef.current.intensity = Math.max(0, pulse);
    }
    if (hornRingRef.current) {
      if (liveEffectsBuffer.hornPulse > 0.01) {
        const p = liveEffectsBuffer.hornPulse;
        const scale = 0.6 + (1 - p) * 2.8;
        hornRingRef.current.visible = true;
        hornRingRef.current.scale.set(scale, scale, 1);
        hornRingRef.current.material.opacity = p * 0.85;
        liveEffectsBuffer.hornPulse = Math.max(0, p - delta * 1.8);
      } else {
        hornRingRef.current.visible = false;
      }
    }
  });

  return (
    <group name="ExcavatorUpperBody" position={[0, 0.72, 0]}>
      {/* Dark Lower Turret Chassis Frame */}
      <mesh position={[0, 0.08, -0.22]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.16, 2.48]} />
        <meshStandardMaterial color="#241A16" roughness={0.72} metalness={0.35} />
      </mesh>

      {/* Main Vibrant JCB Yellow Body Deck */}
      <mesh position={[0, 0.3, -0.22]} castShadow receiveShadow>
        <boxGeometry args={[1.88, 0.36, 2.42]} />
        <meshStandardMaterial
          map={textures?.yellowSteel || null}
          color="#FFC928"
          roughness={0.36}
          metalness={0.14}
        />
      </mesh>

      {/* Stepped Rear Counterweight Block */}
      <mesh position={[0, 0.62, -1.16]} castShadow receiveShadow>
        <boxGeometry args={[1.86, 0.68, 0.68]} />
        <meshStandardMaterial color="#362A27" roughness={0.55} metalness={0.32} />
      </mesh>
      <mesh position={[0, 0.99, -1.12]} castShadow>
        <boxGeometry args={[1.76, 0.1, 0.56]} />
        <meshStandardMaterial color="#FFC928" roughness={0.38} />
      </mesh>
      {/* Rear Hazard Bumper */}
      <mesh position={[0, 0.42, -1.51]} castShadow>
        <boxGeometry args={[1.7, 0.22, 0.06]} />
        <meshStandardMaterial map={textures?.hazard || null} color="#ffffff" roughness={0.45} />
      </mesh>

      {/* Engine Compartment (Right Side) with Orange Accent Trim & Louvers */}
      <mesh position={[0.4, 0.72, -0.42]} castShadow receiveShadow>
        <boxGeometry args={[1.04, 0.54, 1.24]} />
        <meshStandardMaterial
          map={textures?.yellowSteel || null}
          color="#FFB014"
          roughness={0.38}
          metalness={0.16}
        />
      </mesh>
      <mesh position={[0.4, 1.01, -0.44]} castShadow>
        <boxGeometry args={[0.92, 0.08, 1.1]} />
        <meshStandardMaterial color="#362A27" roughness={0.6} />
      </mesh>
      {/* Side Radiator Louver Grill */}
      {[0.62, 0.74, 0.86].map((y, idx) => (
        <mesh key={idx} position={[0.93, y, -0.44]}>
          <boxGeometry args={[0.04, 0.06, 0.82]} />
          <meshStandardMaterial color="#1E1715" roughness={0.7} />
        </mesh>
      ))}
      {/* Side Handrail */}
      <mesh position={[0.94, 0.54, 0.36]}>
        <boxGeometry args={[0.04, 0.44, 0.04]} />
        <meshStandardMaterial color="#241A16" roughness={0.5} />
      </mesh>
      <mesh position={[0.94, 0.74, 0.02]}>
        <boxGeometry args={[0.04, 0.04, 0.72]} />
        <meshStandardMaterial color="#241A16" roughness={0.5} />
      </mesh>

      {/* Exhaust Pipe & Muffler Shield */}
      <mesh position={[0.66, 1.18, -0.8]} castShadow>
        <cylinderGeometry args={[0.075, 0.09, 0.36, 10]} />
        <meshStandardMaterial color="#2B2422" roughness={0.5} metalness={0.65} />
      </mesh>
      <mesh position={[0.66, 1.44, -0.8]} castShadow>
        <cylinderGeometry args={[0.048, 0.055, 0.34, 10]} />
        <meshStandardMaterial color="#64748B" roughness={0.35} metalness={0.78} />
      </mesh>

      {/* Framed Glass Operator Cab (Left Side) */}
      <group position={[-0.44, 1.0, 0.18]}>
        {/* Lower Yellow Cab Door & Skirt */}
        <mesh position={[0, -0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.46, 1.2]} />
          <meshStandardMaterial
            map={textures?.yellowSteel || null}
            color="#FFC928"
            roughness={0.38}
          />
        </mesh>
        {/* Cab Back Panel */}
        <mesh position={[0, 0.14, -0.54]} castShadow>
          <boxGeometry args={[0.96, 0.82, 0.12]} />
          <meshStandardMaterial color="#2C2421" roughness={0.55} />
        </mesh>
        {/* 4 Dark Steel Cab Pillars */}
        {[
          [-0.43, 0.55],
          [0.43, 0.55],
          [-0.43, -0.55],
          [0.43, -0.55],
        ].map(([px, pz], idx) => (
          <mesh key={idx} position={[px, 0.18, pz]} castShadow>
            <boxGeometry args={[0.11, 0.82, 0.11]} />
            <meshStandardMaterial color="#241A16" roughness={0.5} metalness={0.45} />
          </mesh>
        ))}

        {/* Interior Operator Seat & Control Levers */}
        <mesh position={[0.02, -0.04, -0.18]}>
          <boxGeometry args={[0.42, 0.46, 0.36]} />
          <meshStandardMaterial color="#3E2B23" roughness={0.8} />
        </mesh>
        <mesh position={[0.02, 0.24, -0.3]}>
          <boxGeometry args={[0.38, 0.32, 0.12]} />
          <meshStandardMaterial color="#241A16" roughness={0.75} />
        </mesh>
        <mesh position={[-0.18, -0.02, 0.18]}>
          <boxGeometry args={[0.05, 0.22, 0.05]} />
          <meshStandardMaterial color="#FF8A00" />
        </mesh>
        <mesh position={[0.2, -0.02, 0.18]}>
          <boxGeometry args={[0.05, 0.22, 0.05]} />
          <meshStandardMaterial color="#FF8A00" />
        </mesh>

        {/* Clear Sky-Blue Tinted Glass Panes */}
        <mesh position={[0, 0.18, 0.56]}>
          <boxGeometry args={[0.78, 0.74, 0.04]} />
          <meshStandardMaterial
            color="#60C5FF"
            roughness={0.08}
            metalness={0.45}
            transparent
            opacity={0.52}
          />
        </mesh>
        <mesh position={[-0.46, 0.18, 0]}>
          <boxGeometry args={[0.04, 0.74, 0.98]} />
          <meshStandardMaterial
            color="#60C5FF"
            roughness={0.08}
            metalness={0.45}
            transparent
            opacity={0.48}
          />
        </mesh>
        <mesh position={[0.46, 0.18, 0]}>
          <boxGeometry args={[0.04, 0.74, 0.98]} />
          <meshStandardMaterial
            color="#60C5FF"
            roughness={0.08}
            metalness={0.45}
            transparent
            opacity={0.44}
          />
        </mesh>

        {/* Thick Yellow Cab Roof & Visor Overhang */}
        <mesh position={[0, 0.62, 0.02]} castShadow>
          <boxGeometry args={[1.04, 0.12, 1.3]} />
          <meshStandardMaterial color="#FFC928" roughness={0.36} />
        </mesh>
        <mesh position={[0, 0.7, -0.02]} castShadow>
          <boxGeometry args={[0.88, 0.06, 1.06]} />
          <meshStandardMaterial color="#FFE26A" roughness={0.35} />
        </mesh>

        {/* Amber Warning Beacon on Roof */}
        <mesh position={[-0.25, 0.78, -0.25]}>
          <cylinderGeometry args={[0.085, 0.095, 0.15, 8]} />
          <meshStandardMaterial
            color="#FF8A00"
            emissive="#FF8A00"
            emissiveIntensity={active ? 1.45 : 0.4}
          />
        </mesh>
        {/* Expanding 3D Horn Soundwave Ring */}
        <mesh
          ref={hornRingRef}
          visible={false}
          position={[0, 0.9, 0.1]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.38, 0.56, 24]} />
          <meshBasicMaterial color="#FFC928" transparent opacity={0.85} side={2} />
        </mesh>
        <pointLight
          ref={beaconRef}
          position={[-0.25, 0.96, -0.25]}
          color="#FFC928"
          distance={3.6}
          intensity={0.45}
        />
      </group>

      {/* Twin Front Work Headlights */}
      <mesh position={[0.64, 0.44, 1.0]}>
        <boxGeometry args={[0.2, 0.13, 0.06]} />
        <meshStandardMaterial color="#FFF6D6" emissive="#FFC928" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[0.36, 0.44, 1.0]}>
        <boxGeometry args={[0.2, 0.13, 0.06]} />
        <meshStandardMaterial color="#FFF6D6" emissive="#FFC928" emissiveIntensity={1.1} />
      </mesh>

      {/* Heavy Boom Mount Bracket */}
      <mesh position={[0.15, 0.5, 0.54]} castShadow>
        <boxGeometry args={[0.48, 0.52, 0.62]} />
        <meshStandardMaterial color="#362A27" roughness={0.48} metalness={0.55} />
      </mesh>

      {children}
    </group>
  );
}
