import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { SITE_ZONES } from '../gameplay/GameConstants';
import { soilVoxelSystem } from '../mechanics/SoilVoxelSystem';
import { getPixelTextures } from '../textures/PixelTextures';

const MAX_SOIL_VOXELS = 120;

const SCATTERED_CLODS = [
  { p: [-2.8, 0.11, 3.6], s: [0.34, 0.22, 0.32], c: '#8E5026' },
  { p: [-2.1, 0.09, 4.1], s: [0.28, 0.18, 0.28], c: '#A15E2E' },
  { p: [-3.6, 0.14, 3.9], s: [0.42, 0.26, 0.36], c: '#7A421E' },
  { p: [-1.4, 0.09, 3.3], s: [0.26, 0.16, 0.24], c: '#B36C38' },
  { p: [-2.4, 0.12, 1.1], s: [0.32, 0.2, 0.3], c: '#7A421E' },
  { p: [-4.1, 0.12, 2.7], s: [0.38, 0.22, 0.34], c: '#9A572B' },
  { p: [0.2, 0.08, 2.8], s: [0.24, 0.14, 0.24], c: '#A15E2E' },
  { p: [-0.8, 0.1, 4.3], s: [0.3, 0.18, 0.26], c: '#8E5026' },
];

function VoxelSoilPit({ radius, highlighted, previewMode }) {
  const meshRef = useRef();
  const lastVersionRef = useRef(-1);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);
  const textures = getPixelTextures();

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (lastVersionRef.current === soilVoxelSystem.version) return;
    lastVersionRef.current = soilVoxelSystem.version;

    const voxels = soilVoxelSystem.voxels;
    for (let i = 0; i < MAX_SOIL_VOXELS; i++) {
      const v = voxels[i];
      if (!v || !v.active) {
        dummy.position.set(0, -25, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      } else {
        dummy.position.set(v.x, v.y, v.z);
        dummy.rotation.set(0, 0, 0);
        const s = v.size * 0.96;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        colorObj.set(v.color);
        mesh.setColorAt(i, colorObj);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  const [cx, , cz] = SITE_ZONES.DIG_ZONE.center;

  return (
    <group name="VoxelSoilPit">
      <instancedMesh
        ref={meshRef}
        args={[null, null, MAX_SOIL_VOXELS]}
        frustumCulled={false}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={textures?.soil || null}
          bumpMap={textures?.soilBump || null}
          bumpScale={0.03}
          roughness={0.94}
          metalness={0.02}
        />
      </instancedMesh>

      {/* Pit Base Pad & Gameplay Target Ring */}
      <group position={[cx, 0.015, cz]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[radius * 0.92, 24]} />
          <meshStandardMaterial
            map={textures?.soil || null}
            color="#723E1E"
            roughness={0.96}
          />
        </mesh>
        {!previewMode && (
          <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[radius - 0.14, radius + 0.14, 32]} />
            <meshBasicMaterial
              color={highlighted ? '#64B947' : '#FFC928'}
              transparent
              opacity={highlighted ? 0.98 : 0.78}
            />
          </mesh>
        )}
      </group>

      {/* Scattered Voxel Dirt Clods around Excavation Pit */}
      {SCATTERED_CLODS.map((clod, idx) => (
        <mesh key={idx} position={clod.p} castShadow receiveShadow>
          <boxGeometry args={clod.s} />
          <meshStandardMaterial
            map={textures?.soil || null}
            color={clod.c}
            roughness={0.94}
          />
        </mesh>
      ))}
    </group>
  );
}

const DUMPER_SOIL_BLOCKS = [
  { p: [0, -0.08, 0], s: [1.58, 0.24, 1.98], c: '#8E5026', layer: 1 },
  { p: [-0.36, 0.12, -0.35], s: [0.76, 0.24, 0.92], c: '#A15E2E', layer: 2 },
  { p: [0.34, 0.12, -0.25], s: [0.78, 0.24, 0.96], c: '#7A421E', layer: 2 },
  { p: [0, 0.14, 0.45], s: [1.38, 0.24, 0.88], c: '#9A572B', layer: 2 },
  { p: [-0.18, 0.34, -0.08], s: [0.88, 0.24, 1.1], c: '#B36C38', layer: 3 },
  { p: [0.28, 0.3, 0.2], s: [0.68, 0.22, 0.85], c: '#844620', layer: 3 },
  { p: [-0.35, 0.3, 0.35], s: [0.58, 0.2, 0.65], c: '#A15E2E', layer: 3 },
  { p: [0.02, 0.52, -0.02], s: [0.78, 0.22, 0.86], c: '#C47842', layer: 4 },
  { p: [-0.22, 0.56, 0.12], s: [0.44, 0.18, 0.48], c: '#8E5026', layer: 4 },
  { p: [0.24, 0.48, -0.24], s: [0.42, 0.18, 0.46], c: '#9A572B', layer: 4 },
];

function DumpTruck({
  position,
  rotationY,
  fillRatio,
  highlighted,
  hasLoadToDump,
  previewMode = false,
}) {
  const beaconBobRef = useRef();
  const bedBounceRef = useRef();
  const bounceVelRef = useRef(0);
  const prevFillRef = useRef(fillRatio);
  const textures = getPixelTextures();

  useEffect(() => {
    if (fillRatio > prevFillRef.current + 0.01) {
      bounceVelRef.current = 0.24;
    }
    prevFillRef.current = fillRatio;
  }, [fillRatio]);

  useFrame((state, delta) => {
    if (beaconBobRef.current) {
      beaconBobRef.current.position.y = 2.48 + Math.sin(state.clock.elapsedTime * 5) * 0.18;
    }
    if (bedBounceRef.current) {
      if (bounceVelRef.current > 0.001) {
        const t = state.clock.elapsedTime * 28;
        bedBounceRef.current.position.y = Math.sin(t) * bounceVelRef.current;
        bounceVelRef.current = Math.max(0, bounceVelRef.current - delta * 0.65);
      } else {
        bedBounceRef.current.position.y = 0;
      }
    }
  });

  const layersVisible = Math.ceil(fillRatio * 4);

  return (
    <group position={position} rotation={[0, rotationY, 0]} name="DumpTruck">
      <group ref={bedBounceRef}>
        {/* Main Heavy Steel Chassis Frame */}
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.76, 0.3, 3.96]} />
          <meshStandardMaterial color="#241A16" roughness={0.7} metalness={0.38} />
        </mesh>

        {/* Wheel Arch Mudguards */}
        {[-0.96, 0.96].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.72, -1.25]} castShadow>
              <boxGeometry args={[0.32, 0.1, 0.88]} />
              <meshStandardMaterial color="#2D2320" roughness={0.7} />
            </mesh>
            <mesh position={[x, 0.72, 0.8]} castShadow>
              <boxGeometry args={[0.32, 0.1, 1.85]} />
              <meshStandardMaterial color="#2D2320" roughness={0.7} />
            </mesh>
          </group>
        ))}

        {/* Detailed Quarry Truck Cab (Front -Z) */}
        <group position={[0, 1.12, -1.28]}>
          {/* Lower Engine Nose / Hood */}
          <mesh position={[0, -0.22, -0.26]} castShadow receiveShadow>
            <boxGeometry args={[1.64, 0.64, 0.86]} />
            <meshStandardMaterial
              map={textures?.yellowSteel || null}
              color="#FFC928"
              roughness={0.36}
            />
          </mesh>
          {/* Radiator Grille with Chrome Slats */}
          <mesh position={[0, -0.2, -0.7]}>
            <boxGeometry args={[0.96, 0.44, 0.05]} />
            <meshStandardMaterial color="#1E1715" roughness={0.65} />
          </mesh>
          {[-0.12, 0, 0.12].map((y, idx) => (
            <mesh key={idx} position={[0, -0.2 + y, -0.73]}>
              <boxGeometry args={[0.82, 0.05, 0.03]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.28} metalness={0.72} />
            </mesh>
          ))}
          {/* Twin Front Headlights */}
          <mesh position={[-0.62, -0.26, -0.7]}>
            <boxGeometry args={[0.2, 0.15, 0.05]} />
            <meshStandardMaterial color="#FFF6D6" emissive="#FFC928" emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[0.62, -0.26, -0.7]}>
            <boxGeometry args={[0.2, 0.15, 0.05]} />
            <meshStandardMaterial color="#FFF6D6" emissive="#FFC928" emissiveIntensity={1.1} />
          </mesh>

          {/* Upper Cab Frame */}
          <mesh position={[0, 0.24, 0.08]} castShadow receiveShadow>
            <boxGeometry args={[1.64, 0.96, 0.98]} />
            <meshStandardMaterial
              map={textures?.yellowSteel || null}
              color="#FFC928"
              roughness={0.36}
            />
          </mesh>
          {/* Dark Window Frame Trim */}
          <mesh position={[0, 0.34, -0.415]}>
            <boxGeometry args={[1.48, 0.58, 0.04]} />
            <meshStandardMaterial color="#241A16" roughness={0.6} />
          </mesh>
          {/* Front Windshield Glass */}
          <mesh position={[0, 0.34, -0.43]}>
            <boxGeometry args={[1.32, 0.44, 0.04]} />
            <meshStandardMaterial color="#67C9FF" roughness={0.1} metalness={0.55} />
          </mesh>
          {/* Side Windows */}
          <mesh position={[-0.83, 0.34, 0.06]}>
            <boxGeometry args={[0.04, 0.44, 0.62]} />
            <meshStandardMaterial color="#67C9FF" roughness={0.1} metalness={0.55} />
          </mesh>
          <mesh position={[0.83, 0.34, 0.06]}>
            <boxGeometry args={[0.04, 0.44, 0.62]} />
            <meshStandardMaterial color="#67C9FF" roughness={0.1} metalness={0.55} />
          </mesh>
          {/* Side Mirrors */}
          {[-0.92, 0.92].map((mx, idx) => (
            <mesh key={idx} position={[mx, 0.32, -0.34]} castShadow>
              <boxGeometry args={[0.1, 0.26, 0.08]} />
              <meshStandardMaterial color="#241A16" roughness={0.6} />
            </mesh>
          ))}
          {/* Cab Roof & White/Cream Cap */}
          <mesh position={[0, 0.76, 0.06]} castShadow>
            <boxGeometry args={[1.72, 0.12, 1.06]} />
            <meshStandardMaterial color="#FFF3D4" roughness={0.42} />
          </mesh>
          {/* Glowing Amber Roof Beacon */}
          <mesh position={[0, 0.89, -0.06]}>
            <boxGeometry args={[0.24, 0.14, 0.24]} />
            <meshStandardMaterial color="#FF8A00" emissive="#FF8A00" emissiveIntensity={1.1} />
          </mesh>
          {/* Heavy Front Hazard Bumper */}
          <mesh position={[0, -0.58, -0.68]} castShadow>
            <boxGeometry args={[1.76, 0.26, 0.16]} />
            <meshStandardMaterial map={textures?.hazard || null} color="#ffffff" roughness={0.5} />
          </mesh>
        </group>

        {/* Heavy Ribbed Quarry Dump Bed (Rear +Z) */}
        <group position={[0, 0.96, 0.56]}>
          {/* Floor */}
          <mesh position={[0, -0.32, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.94, 0.16, 2.38]} />
            <meshStandardMaterial color="#E07D00" roughness={0.48} metalness={0.22} />
          </mesh>
          {/* Left & Right Bed Side Walls */}
          <mesh position={[-0.9, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.15, 0.88, 2.38]} />
            <meshStandardMaterial
              map={textures?.yellowSteel || null}
              color="#FFC928"
              roughness={0.38}
              metalness={0.16}
            />
          </mesh>
          <mesh position={[0.9, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.15, 0.88, 2.38]} />
            <meshStandardMaterial
              map={textures?.yellowSteel || null}
              color="#FFC928"
              roughness={0.38}
              metalness={0.16}
            />
          </mesh>

          {/* Vertical Structural Side Ribs */}
          {[-0.85, -0.28, 0.28, 0.85].map((rz, idx) => (
            <group key={idx}>
              <mesh position={[-0.99, 0.16, rz]} castShadow>
                <boxGeometry args={[0.06, 0.86, 0.12]} />
                <meshStandardMaterial color="#E69500" roughness={0.44} />
              </mesh>
              <mesh position={[0.99, 0.16, rz]} castShadow>
                <boxGeometry args={[0.06, 0.86, 0.12]} />
                <meshStandardMaterial color="#E69500" roughness={0.44} />
              </mesh>
            </group>
          ))}

          {/* Top Dark Steel Rim Rails */}
          <mesh position={[-0.9, 0.63, 0]} castShadow>
            <boxGeometry args={[0.2, 0.08, 2.42]} />
            <meshStandardMaterial color="#382B26" roughness={0.55} />
          </mesh>
          <mesh position={[0.9, 0.63, 0]} castShadow>
            <boxGeometry args={[0.2, 0.08, 2.42]} />
            <meshStandardMaterial color="#382B26" roughness={0.55} />
          </mesh>

          {/* Side Orange Accent Stripes */}
          <mesh position={[-0.99, 0.18, 0]}>
            <boxGeometry args={[0.03, 0.14, 2.24]} />
            <meshStandardMaterial color="#FF7A00" roughness={0.42} />
          </mesh>
          <mesh position={[0.99, 0.18, 0]}>
            <boxGeometry args={[0.03, 0.14, 2.24]} />
            <meshStandardMaterial color="#FF7A00" roughness={0.42} />
          </mesh>

          {/* Front Headboard & Overhanging Cab Rock-Guard Canopy */}
          <mesh position={[0, 0.16, -1.12]} castShadow>
            <boxGeometry args={[1.82, 0.9, 0.15]} />
            <meshStandardMaterial color="#FF9500" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.72, -1.36]} rotation={[0.16, 0, 0]} castShadow>
            <boxGeometry args={[1.84, 0.1, 0.68]} />
            <meshStandardMaterial color="#FFC928" roughness={0.38} />
          </mesh>

          {/* Rear Tailgate Lip */}
          <mesh position={[0, 0.08, 1.12]} castShadow>
            <boxGeometry args={[1.82, 0.72, 0.15]} />
            <meshStandardMaterial color="#FF9500" roughness={0.42} />
          </mesh>

          {/* Staggered Multi-Block Voxel Soil Mound Inside Bed */}
          {DUMPER_SOIL_BLOCKS.map(
            (b, idx) =>
              layersVisible >= b.layer && (
                <mesh key={idx} position={b.p} castShadow receiveShadow>
                  <boxGeometry args={b.s} />
                  <meshStandardMaterial
                    map={textures?.soil || null}
                    bumpMap={textures?.soilBump || null}
                    bumpScale={0.03}
                    color={b.c}
                    roughness={0.94}
                  />
                </mesh>
              )
          )}
        </group>
      </group>

      {/* 6 Heavy Off-Road Tires with Tread Detail & Lug Hubs */}
      {[-0.96, 0.96].map((x) =>
        [-1.25, 0.35, 1.25].map((z, idx) => (
          <group key={`${x}-${idx}`} position={[x, 0.39, z]} rotation={[0, 0, Math.PI / 2]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.4, 0.4, 0.32, 14]} />
              <meshStandardMaterial color="#1B1614" roughness={0.86} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.21, 0.21, 0.34, 10]} />
              <meshStandardMaterial color="#FFC928" roughness={0.36} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.09, 0.09, 0.36, 8]} />
              <meshStandardMaterial color="#241A16" roughness={0.45} metalness={0.6} />
            </mesh>
          </group>
        ))
      )}

      {/* Gameplay Unload Zone Target Ring & Arrow (Hidden in Home Preview Mode) */}
      {!previewMode && (
        <>
          <mesh position={[0, 1.56, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.82, 1.08, 28]} />
            <meshBasicMaterial
              color={highlighted ? '#64B947' : hasLoadToDump ? '#39A9F5' : '#FFC928'}
              transparent
              opacity={highlighted ? 0.95 : hasLoadToDump ? 0.85 : 0.42}
            />
          </mesh>
          {hasLoadToDump && (
            <mesh ref={beaconBobRef} position={[0, 2.48, 0.55]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.3, 0.48, 4]} />
              <meshBasicMaterial color={highlighted ? '#64B947' : '#39A9F5'} />
            </mesh>
          )}
        </>
      )}
    </group>
  );
}

function TowerCrane({ position, height = 11 }) {
  const jibRef = useRef();
  const textures = getPixelTextures();

  useFrame((state) => {
    if (jibRef.current) {
      jibRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.38 + 0.48;
    }
  });

  return (
    <group position={position} name="BackgroundTowerCrane">
      {/* Concrete Foundation Pad */}
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.6, 2.1]} />
        <meshStandardMaterial map={textures?.concrete || null} color="#D6C4A8" roughness={0.85} />
      </mesh>

      {/* Open-Lattice Tower Mast (4 Yellow Chord Columns + Lattice Core) */}
      {[
        [-0.4, -0.4],
        [0.4, -0.4],
        [-0.4, 0.4],
        [0.4, 0.4],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, height / 2, cz]} castShadow>
          <boxGeometry args={[0.14, height, 0.14]} />
          <meshStandardMaterial color="#FFC928" roughness={0.4} metalness={0.25} />
        </mesh>
      ))}
      <mesh position={[0, height / 2, 0]} castShadow>
        <boxGeometry args={[0.76, height - 0.4, 0.76]} />
        <meshStandardMaterial
          map={textures?.craneLattice || null}
          color="#FFFFFF"
          roughness={0.5}
          metalness={0.35}
        />
      </mesh>

      {/* Slew Collar & Operator Pod */}
      <mesh position={[0, height - 0.15, 0]} castShadow>
        <boxGeometry args={[1.3, 0.45, 1.3]} />
        <meshStandardMaterial color="#FF8A00" roughness={0.42} />
      </mesh>
      <mesh position={[0.72, height + 0.45, 0.35]} castShadow>
        <boxGeometry args={[0.92, 1.05, 0.92]} />
        <meshStandardMaterial color="#FFC928" roughness={0.4} />
      </mesh>
      <mesh position={[1.19, height + 0.5, 0.35]}>
        <boxGeometry args={[0.04, 0.64, 0.64]} />
        <meshStandardMaterial color="#67C9FF" roughness={0.15} metalness={0.5} />
      </mesh>

      {/* Rotating Jib Assembly */}
      <group ref={jibRef} position={[0, height + 0.45, 0]}>
        {/* Apex Mast Peak Above Jib */}
        <mesh position={[0, 1.35, 0]} castShadow>
          <boxGeometry args={[0.62, 2.3, 0.62]} />
          <meshStandardMaterial map={textures?.craneLattice || null} color="#FFFFFF" />
        </mesh>
        <mesh position={[0, 2.55, 0]}>
          <boxGeometry args={[0.35, 0.25, 0.35]} />
          <meshStandardMaterial color="#FF8A00" />
        </mesh>

        {/* Front Lattice Jib Boom */}
        <mesh position={[3.1, 0.1, 0]} castShadow>
          <boxGeometry args={[8.4, 0.68, 0.68]} />
          <meshStandardMaterial map={textures?.craneLattice || null} color="#FFFFFF" />
        </mesh>
        {/* Top & Bottom Jib Chord Beams */}
        <mesh position={[3.1, 0.48, 0]} castShadow>
          <boxGeometry args={[8.6, 0.12, 0.72]} />
          <meshStandardMaterial color="#FFC928" roughness={0.38} />
        </mesh>
        <mesh position={[3.1, -0.26, 0]} castShadow>
          <boxGeometry args={[8.6, 0.12, 0.72]} />
          <meshStandardMaterial color="#FFC928" roughness={0.38} />
        </mesh>

        {/* Rear Counter-Jib + Concrete Counterweights */}
        <mesh position={[-2.1, 0.1, 0]} castShadow>
          <boxGeometry args={[3.4, 0.55, 0.68]} />
          <meshStandardMaterial map={textures?.craneLattice || null} color="#FFFFFF" />
        </mesh>
        {[-3.2, -2.55, -1.9].map((wx, idx) => (
          <mesh key={idx} position={[wx, 0.18, 0]} castShadow>
            <boxGeometry args={[0.52, 1.15, 1.15]} />
            <meshStandardMaterial
              map={textures?.concrete || null}
              color="#94A3B8"
              roughness={0.75}
            />
          </mesh>
        ))}

        {/* Diagonal Tension Guy Cables from Apex Peak */}
        <mesh position={[2.6, 1.3, 0]} rotation={[0, 0, -0.41]}>
          <boxGeometry args={[5.8, 0.06, 0.06]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>
        <mesh position={[-1.4, 1.35, 0]} rotation={[0, 0, 0.68]}>
          <boxGeometry args={[3.4, 0.06, 0.06]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>

        {/* Sliding Trolley, Steel Cable & Hook */}
        <mesh position={[5.2, -0.34, 0]} castShadow>
          <boxGeometry args={[0.78, 0.22, 0.78]} />
          <meshStandardMaterial color="#FF8A00" />
        </mesh>
        <mesh position={[5.2, -2.15, 0]}>
          <boxGeometry args={[0.08, 3.6, 0.08]} />
          <meshStandardMaterial color="#1E293B" />
        </mesh>
        <mesh position={[5.2, -4.0, 0]} castShadow>
          <boxGeometry args={[0.42, 0.45, 0.34]} />
          <meshStandardMaterial color="#EF4444" roughness={0.4} />
        </mesh>
        <mesh position={[5.2, -4.32, 0]} castShadow>
          <boxGeometry args={[1.6, 0.22, 0.24]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

function BackgroundBuilding({ position }) {
  const textures = getPixelTextures();
  return (
    <group position={position} name="BackgroundBuilding">
      {/* Concrete Floor Slabs */}
      {[0.25, 2.25, 4.25, 6.25].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.6, 0.44, 4.6]} />
          <meshStandardMaterial
            map={textures?.concrete || null}
            color="#DDD2C0"
            roughness={0.8}
          />
        </mesh>
      ))}

      {/* Reinforced Concrete Perimeter Columns */}
      {[-3.45, -1.15, 1.15, 3.45].map((x) =>
        [-1.95, 1.95].map((z, idx) => (
          <mesh key={`${x}-${idx}`} position={[x, 3.55, z]} castShadow>
            <boxGeometry args={[0.52, 7.1, 0.52]} />
            <meshStandardMaterial
              map={textures?.concrete || null}
              color="#CFC3B0"
              roughness={0.78}
            />
          </mesh>
        ))
      )}

      {/* Partial Brick Infill Walls on Ground & 2nd Level */}
      <mesh position={[-2.3, 1.25, -0.4]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 1.65, 2.2]} />
        <meshStandardMaterial map={textures?.brickWall || null} color="#FFFFFF" roughness={0.88} />
      </mesh>
      <mesh position={[2.25, 1.25, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 1.65, 2.4]} />
        <meshStandardMaterial map={textures?.brickWall || null} color="#FFFFFF" roughness={0.88} />
      </mesh>
      <mesh position={[-0.1, 3.25, -0.6]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 1.6, 1.9]} />
        <meshStandardMaterial map={textures?.brickWall || null} color="#FFFFFF" roughness={0.88} />
      </mesh>

      {/* Wooden & Steel Scaffolding Along Front Facade */}
      {[-3.1, -1.5, 0.1, 1.7].map((sx, idx) => (
        <mesh key={idx} position={[sx, 2.6, 2.55]} castShadow>
          <boxGeometry args={[0.12, 5.2, 0.12]} />
          <meshStandardMaterial color="#6B3E21" roughness={0.8} />
        </mesh>
      ))}
      {[1.65, 3.65, 5.1].map((sy, idx) => (
        <mesh key={idx} position={[-0.7, sy, 2.4]} castShadow>
          <boxGeometry args={[5.1, 0.14, 0.55]} />
          <meshStandardMaterial map={textures?.woodCrate || null} color="#C48754" roughness={0.8} />
        </mesh>
      ))}

      {/* Orange Hazard Guard Rails on Upper Floors */}
      <mesh position={[0, 4.75, 2.15]} castShadow>
        <boxGeometry args={[6.9, 0.24, 0.1]} />
        <meshStandardMaterial map={textures?.hazard || null} color="#FFFFFF" />
      </mesh>
      <mesh position={[0, 6.72, 2.15]} castShadow>
        <boxGeometry args={[6.9, 0.26, 0.1]} />
        <meshStandardMaterial map={textures?.hazard || null} color="#FFFFFF" />
      </mesh>

      {/* Roof Rebar & Stacked Material Pallets */}
      {[-2.2, 0.4, 2.1].map((rx, idx) => (
        <mesh key={idx} position={[rx, 6.75, -0.5]} castShadow>
          <boxGeometry args={[0.9, 0.55, 0.9]} />
          <meshStandardMaterial map={textures?.woodCrate || null} color="#FFFFFF" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function SiteOfficeHut({ position }) {
  const textures = getPixelTextures();
  return (
    <group position={position} rotation={[0, 0.34, 0]} name="SiteOfficeHut">
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 2.1, 2.4]} />
        <meshStandardMaterial map={textures?.woodCrate || null} color="#FFF0C5" roughness={0.78} />
      </mesh>
      <mesh position={[0, 2.28, 0]} castShadow>
        <boxGeometry args={[3.55, 0.3, 2.75]} />
        <meshStandardMaterial color="#FFC928" roughness={0.42} />
      </mesh>
      <mesh position={[0, 1.24, 1.22]}>
        <boxGeometry args={[1.22, 0.78, 0.05]} />
        <meshStandardMaterial color="#50301F" />
      </mesh>
      <mesh position={[0, 1.24, 1.24]}>
        <boxGeometry args={[1.02, 0.58, 0.05]} />
        <meshStandardMaterial color="#60C5FF" roughness={0.18} metalness={0.4} />
      </mesh>
      <mesh position={[1.02, 0.86, 1.22]}>
        <boxGeometry args={[0.65, 1.44, 0.06]} />
        <meshStandardMaterial color="#50301F" roughness={0.7} />
      </mesh>
    </group>
  );
}

function SupplyProps({ position }) {
  const textures = getPixelTextures();
  return (
    <group position={position} rotation={[0, -0.25, 0]} name="SupplyProps">
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.92, 0.92]} />
        <meshStandardMaterial map={textures?.woodCrate || null} color="#ffffff" roughness={0.82} />
      </mesh>
      <mesh position={[1.0, 0.45, 0.1]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.92, 0.92]} />
        <meshStandardMaterial map={textures?.woodCrate || null} color="#ffffff" roughness={0.82} />
      </mesh>
      <mesh position={[0.45, 1.34, 0.05]} rotation={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[0.84, 0.84, 0.84]} />
        <meshStandardMaterial map={textures?.woodCrate || null} color="#ffffff" roughness={0.82} />
      </mesh>
      {[0.2, 0.56].map((y, idx) => (
        <mesh key={idx} position={[-1.4, y, 0.2]} rotation={[Math.PI / 2, 0, 0.15]} castShadow>
          <cylinderGeometry args={[0.19, 0.19, 2.25, 10]} />
          <meshStandardMaterial color="#FF8A00" roughness={0.42} />
        </mesh>
      ))}
    </group>
  );
}

function TerracedHill({ position, scale = [1, 1, 1] }) {
  const textures = getPixelTextures();
  return (
    <group position={position} scale={scale}>
      {/* Lower Stepped Grass-over-Soil Cliff */}
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 1.8, 5.6]} />
        <meshStandardMaterial map={textures?.grassSide || null} color="#FFFFFF" roughness={0.92} />
      </mesh>
      <mesh position={[0, 1.84, 0]} receiveShadow>
        <boxGeometry args={[6.5, 0.16, 5.7]} />
        <meshStandardMaterial color="#58B93D" roughness={0.86} />
      </mesh>
      {/* Mid Terraced Cliff */}
      <mesh position={[-0.7, 2.55, -0.45]} castShadow receiveShadow>
        <boxGeometry args={[3.9, 1.3, 3.5]} />
        <meshStandardMaterial map={textures?.grassSide || null} color="#FFFFFF" roughness={0.92} />
      </mesh>
      <mesh position={[-0.7, 3.24, -0.45]} receiveShadow>
        <boxGeometry args={[4.0, 0.16, 3.6]} />
        <meshStandardMaterial color="#67C84A" roughness={0.86} />
      </mesh>
      {/* Small Voxel Bushes Along Cliff Rim */}
      <mesh position={[1.9, 2.25, 1.4]} castShadow>
        <boxGeometry args={[0.9, 0.72, 0.9]} />
        <meshStandardMaterial map={textures?.leaves || null} color="#FFFFFF" roughness={0.85} />
      </mesh>
      <mesh position={[-2.2, 2.2, 1.6]} castShadow>
        <boxGeometry args={[0.8, 0.65, 0.8]} />
        <meshStandardMaterial map={textures?.leaves || null} color="#FFFFFF" roughness={0.85} />
      </mesh>
    </group>
  );
}

function VoxelTree({ position, scale = 1, phase = 0 }) {
  const canopyRef = useRef();
  const textures = getPixelTextures();

  useFrame((state) => {
    if (canopyRef.current) {
      canopyRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.2 + phase) * 0.035;
    }
  });

  return (
    <group position={position} scale={scale}>
      {/* Bark Trunk & Root Collar */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[0.64, 2.4, 0.64]} />
        <meshStandardMaterial map={textures?.bark || null} color="#FFFFFF" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.95, 0.4, 0.95]} />
        <meshStandardMaterial map={textures?.bark || null} color="#8D5836" roughness={0.92} />
      </mesh>

      {/* Multi-Cluster Minecraft-Style Leaf Canopy */}
      <group ref={canopyRef}>
        <mesh position={[0, 2.85, 0]} castShadow>
          <boxGeometry args={[2.5, 1.35, 2.5]} />
          <meshStandardMaterial map={textures?.leaves || null} color="#FFFFFF" roughness={0.84} />
        </mesh>
        <mesh position={[0, 3.78, 0]} castShadow>
          <boxGeometry args={[1.75, 0.92, 1.75]} />
          <meshStandardMaterial map={textures?.leaves || null} color="#A6F27F" roughness={0.84} />
        </mesh>
        <mesh position={[-0.75, 2.45, 0.55]} castShadow>
          <boxGeometry args={[1.15, 0.95, 1.15]} />
          <meshStandardMaterial map={textures?.leaves || null} color="#7CE05E" roughness={0.84} />
        </mesh>
        <mesh position={[0.78, 2.52, -0.45]} castShadow>
          <boxGeometry args={[1.15, 0.95, 1.15]} />
          <meshStandardMaterial map={textures?.leaves || null} color="#72D153" roughness={0.84} />
        </mesh>
      </group>
    </group>
  );
}

function VoxelCloud({ position, speed = 0.35, scale = 1 }) {
  const cloudRef = useRef();
  useFrame((state) => {
    if (cloudRef.current) {
      cloudRef.current.position.x =
        position[0] + Math.sin(state.clock.elapsedTime * speed * 0.25) * 4.2;
    }
  });
  return (
    <group ref={cloudRef} position={position} scale={scale}>
      {/* Underside Soft Cool Shadow Layer */}
      <mesh position={[0, -0.14, 0]}>
        <boxGeometry args={[3.7, 0.36, 1.75]} />
        <meshBasicMaterial color="#CFE8FF" />
      </mesh>
      {/* Main Bright Cloud Body */}
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[3.5, 0.65, 1.65]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      {/* Upper Puffs */}
      <mesh position={[0.45, 0.62, 0]}>
        <boxGeometry args={[1.95, 0.62, 1.25]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[-0.95, 0.44, 0]}>
        <boxGeometry args={[1.25, 0.46, 1.1]} />
        <meshBasicMaterial color="#F8FCFF" />
      </mesh>
    </group>
  );
}

function SafetyBarrier({ position, rotationY = 0 }) {
  const textures = getPixelTextures();
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.56, 0.24]} />
        <meshStandardMaterial map={textures?.redWhite || null} color="#ffffff" roughness={0.55} />
      </mesh>
      {[-0.75, 0.75].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.32, 0]} castShadow>
            <boxGeometry args={[0.16, 0.64, 0.28]} />
            <meshStandardMaterial color="#362B27" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.06, 0]} castShadow>
            <boxGeometry args={[0.24, 0.12, 0.62]} />
            <meshStandardMaterial color="#241A16" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SafetyCone({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.05, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.48, 0.1, 0.48]} />
        <meshStandardMaterial color="#241A16" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.32, 0.22, 0.32]} />
        <meshStandardMaterial color="#FF6D00" roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow>
        <boxGeometry args={[0.22, 0.16, 0.22]} />
        <meshStandardMaterial color="#FFF5DC" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.54, 0]} castShadow>
        <boxGeometry args={[0.14, 0.18, 0.14]} />
        <meshStandardMaterial color="#FF6D00" roughness={0.42} />
      </mesh>
    </group>
  );
}

function MissionObstacles({ obstacles = [] }) {
  const textures = getPixelTextures();
  return (
    <group name="MissionObstacles">
      {obstacles.map((obs) => (
        <group key={obs.id} position={obs.position}>
          {obs.type === 'pillar' ? (
            <>
              <mesh castShadow receiveShadow>
                <boxGeometry args={obs.size} />
                <meshStandardMaterial
                  map={textures?.concrete || null}
                  color="#EF4444"
                  roughness={0.6}
                />
              </mesh>
              <mesh position={[0, obs.size[1] * 0.38, 0]}>
                <boxGeometry args={[obs.size[0] + 0.06, 0.28, obs.size[2] + 0.06]} />
                <meshStandardMaterial map={textures?.hazard || null} color="#ffffff" />
              </mesh>
            </>
          ) : (
            <mesh castShadow receiveShadow>
              <boxGeometry args={obs.size} />
              <meshStandardMaterial map={textures?.hazard || null} color="#ffffff" roughness={0.55} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

export function ConstructionSite({ previewMode = false }) {
  const inDigZone = useGameStore((s) => s.inDigZone);
  const inUnloadZone = useGameStore((s) => s.inUnloadZone);
  const dumperFill = useGameStore((s) => s.dumperFill);
  const bucketFill = useGameStore((s) => s.bucketFill);
  const mission = useGameStore((s) => s.mission);

  const textures = getPixelTextures();
  const fillRatio = Math.min(1, dumperFill / Math.max(1, mission.targetSoilUnits));

  return (
    <group name="ConstructionSite">
      {/* Vibrant Azure Sky Gradient Backdrop */}
      <mesh position={[0, 14, -44]} rotation={[0, 0, 0]}>
        <planeGeometry args={[120, 48]} />
        <meshBasicMaterial map={textures?.skyGradient || null} fog={false} />
      </mesh>

      {/* Lush Sunny Meadow Grass Outer Terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={textures?.grass || null} color="#ffffff" roughness={0.92} />
      </mesh>

      {/* Warm Excavated Golden-Ochre Dirt Work Pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.2, 0, 1.55]} receiveShadow>
        <circleGeometry args={[7.4, 32]} />
        <meshStandardMaterial map={textures?.dirtPad || null} color="#ffffff" roughness={0.94} />
      </mesh>
      {/* Subtle Stepped Grass/Earth Transition Tuft Clusters */}
      {[
        { p: [-6.8, 0.05, 3.2], s: [1.5, 0.12, 1.4], c: '#58B93D' },
        { p: [-5.5, 0.05, 5.1], s: [1.8, 0.12, 1.3], c: '#67C84A' },
        { p: [6.5, 0.05, 2.8], s: [1.6, 0.12, 1.5], c: '#58B93D' },
        { p: [2.8, 0.05, 5.4], s: [2.2, 0.12, 1.3], c: '#67C84A' },
        { p: [-1.4, 0.04, 5.2], s: [1.4, 0.1, 1.1], c: '#58B93D' },
      ].map((tuft, idx) => (
        <mesh key={idx} position={tuft.p} receiveShadow>
          <boxGeometry args={tuft.s} />
          <meshStandardMaterial map={textures?.grass || null} color={tuft.c} roughness={0.9} />
        </mesh>
      ))}

      {/* Voxel Soil Excavation Pit (Left) */}
      <group
        position={previewMode ? [0.85, -0.04, 0.7] : [0, 0, 0]}
        scale={previewMode ? [0.86, 0.58, 0.86] : [1, 1, 1]}
      >
        <VoxelSoilPit
          radius={mission.digRadius || SITE_ZONES.DIG_ZONE.radius}
          highlighted={!previewMode && inDigZone}
          previewMode={previewMode}
        />
      </group>

      {/* Heavy-Duty Yellow & Orange Quarry Dump Truck (Right) */}
      <DumpTruck
        position={previewMode ? [3.65, 0, 1.45] : SITE_ZONES.DUMP_TRUCK.position}
        rotationY={previewMode ? -1.1 : SITE_ZONES.DUMP_TRUCK.rotationY}
        fillRatio={previewMode ? 0.92 : fillRatio}
        highlighted={!previewMode && inUnloadZone}
        hasLoadToDump={!previewMode && bucketFill > 0}
        previewMode={previewMode}
      />

      {/* Mission Obstacles (Mission 2 & 3) */}
      {!previewMode && <MissionObstacles obstacles={mission.obstacles} />}

      {/* Voxel Site Rocks & Gravel Piles */}
      {[
        { p: [-6.4, 0.28, 1.2], s: [0.88, 0.56, 0.82], c: '#8F8478' },
        { p: [-5.8, 0.22, 4.4], s: [0.7, 0.44, 0.7], c: '#A3988C' },
        { p: [6.5, 0.3, 0.5], s: [0.85, 0.6, 0.85], c: '#8F8478' },
        { p: [5.9, 0.18, -0.3], s: [0.55, 0.36, 0.55], c: '#7B7166' },
      ].map((r, i) => (
        <mesh key={i} position={r.p} castShadow receiveShadow>
          <boxGeometry args={r.s} />
          <meshStandardMaterial map={textures?.concrete || null} color={r.c} roughness={0.9} />
        </mesh>
      ))}

      {/* Terraced Voxel Grassy Cliffs Framing Left & Right Midground */}
      <TerracedHill position={[-10.8, 0, -7.8]} scale={[1.15, 1.05, 1.1]} />
      <TerracedHill position={[14.8, 0, -9.2]} scale={[1.05, 0.95, 1.05]} />

      {/* Site Supervisor Cabin & Supply Props */}
      <SiteOfficeHut position={[-9.5, 0, -3.5]} />
      <SupplyProps position={[9.4, 0, -3.2]} />

      {/* Perimeter Construction Barriers & Safety Cones */}
      <SafetyBarrier position={[-5.6, 0, -2.5]} rotationY={0.42} />
      <SafetyBarrier position={[0, 0, -4.4]} rotationY={0} />
      <SafetyBarrier position={[5.6, 0, -2.5]} rotationY={-0.42} />
      <SafetyBarrier position={[6.1, 0, 4.5]} rotationY={-0.38} />
      {previewMode && (
        <>
          <SafetyBarrier position={[1.95, 0, 4.95]} rotationY={0.22} />
          <SafetyBarrier position={[4.55, 0, 4.65]} rotationY={-0.28} />
        </>
      )}

      <SafetyCone position={[-5.1, 0, 4.7]} />
      <SafetyCone position={[-1.65, 0, 5.4]} />
      <SafetyCone position={[0.95, 0, 5.25]} />
      <SafetyCone position={[6.9, 0, 3.2]} />

      {/* Background Under-Construction Building & Open-Lattice Tower Crane */}
      <BackgroundBuilding position={previewMode ? [5.15, 0, -12.6] : [6.5, 0, -12.5]} />
      <TowerCrane
        position={previewMode ? [8.1, 0, -11.4] : [11.2, 0, -11.5]}
        height={previewMode ? 8.6 : 11}
      />

      {/* Lush Minecraft-Style Voxel Trees */}
      <VoxelTree position={[-9.5, 1.85, -7.2]} scale={1.15} phase={0.2} />
      <VoxelTree position={[-7.6, 0, -11.6]} scale={1.0} phase={1.4} />
      <VoxelTree position={[-13.2, 0, -2.5]} scale={1.1} phase={2.1} />
      <VoxelTree position={[14.2, 0, -5.5]} scale={1.15} phase={0.8} />
      <VoxelTree position={[-2.2, 0, -14.8]} scale={1.05} phase={1.9} />

      {/* Dimensional Stepped White Clouds Across Bright Blue Sky */}
      <VoxelCloud position={[-9.5, 11.4, -18]} speed={0.35} scale={1.05} />
      <VoxelCloud position={[5.5, 12.6, -19]} speed={0.25} scale={1.15} />
      <VoxelCloud position={[14, 11.2, -16]} speed={0.42} scale={0.95} />
      <VoxelCloud position={[-2.5, 13.8, -23]} speed={0.28} scale={1.2} />
    </group>
  );
}
