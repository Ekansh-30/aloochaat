import { useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, RenderTexture } from '@react-three/drei';
import * as THREE from 'three';
import { soundEngine } from '../../audio/SoundEngine';
import { Excavator } from '../excavator/Excavator';
import { ConstructionSite } from '../scene/ConstructionSite';
import { Lighting } from '../scene/Lighting';
import { getPixelTextures } from '../textures/PixelTextures';
import { getRoomTextures } from './RoomTextures';

const TV_SCREEN_W = 5.92;
const TV_SCREEN_H = 3.92;
const TV_CENTER_Y = 2.26;
const TV_SCREEN_Z = 0.31;

function TVPreviewCamera() {
  const camRef = useRef();
  useFrame((state) => {
    if (!camRef.current) return;
    const t = state.clock.elapsedTime;
    camRef.current.position.set(
      0.08 + Math.sin(t * 0.25) * 0.18,
      2.92 + Math.sin(t * 0.2) * 0.08,
      11.15
    );
    camRef.current.lookAt(0.08, 2.02, 0.2);
  });

  return (
    <PerspectiveCamera
      ref={camRef}
      makeDefault
      manual
      aspect={TV_SCREEN_W / TV_SCREEN_H}
      fov={43}
      near={0.1}
      far={130}
      position={[0.08, 2.92, 11.15]}
    />
  );
}

function RoomCameraRig({ pointerRef, overlayRef }) {
  const { camera, size } = useThree();
  const topLeft = useRef(new THREE.Vector3());
  const bottomRight = useRef(new THREE.Vector3());
  const smoothPointer = useRef({ x: 0, y: 0 });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const aspect = Math.max(0.42, size.width / Math.max(1, size.height));
    const fovRad = THREE.MathUtils.degToRad(38);
    const halfTan = Math.tan(fovRad / 2);

    // Keeps TV centered & commanding while showing outer desk lanterns, window, shelves & both controllers
    const targetVisibleW = aspect >= 1.25 ? 10.65 : 7.0;
    const dist = Math.max(9.75, targetVisibleW / (2 * aspect * halfTan));

    smoothPointer.current.x = THREE.MathUtils.lerp(
      smoothPointer.current.x,
      pointerRef.current.x,
      dt * 5
    );
    smoothPointer.current.y = THREE.MathUtils.lerp(
      smoothPointer.current.y,
      pointerRef.current.y,
      dt * 5
    );

    const px = smoothPointer.current.x * 0.2;
    const py = smoothPointer.current.y * 0.09;

    camera.position.set(px, 2.38 - py, TV_SCREEN_Z + dist);
    camera.lookAt(px * 0.18, 2.18, TV_SCREEN_Z);
    camera.updateMatrixWorld();

    // Project 3D CRT glass bounds to viewport CSS pixels so HTML UI locks cleanly inside TV screen
    if (overlayRef?.current) {
      topLeft.current
        .set(-TV_SCREEN_W / 2, TV_CENTER_Y + TV_SCREEN_H / 2, TV_SCREEN_Z)
        .project(camera);
      bottomRight.current
        .set(TV_SCREEN_W / 2, TV_CENTER_Y - TV_SCREEN_H / 2, TV_SCREEN_Z)
        .project(camera);

      const x1 = ((topLeft.current.x + 1) / 2) * size.width;
      const y1 = ((1 - topLeft.current.y) / 2) * size.height;
      const x2 = ((bottomRight.current.x + 1) / 2) * size.width;
      const y2 = ((1 - bottomRight.current.y) / 2) * size.height;

      const el = overlayRef.current;
      el.style.left = `${x1.toFixed(1)}px`;
      el.style.top = `${y1.toFixed(1)}px`;
      el.style.width = `${Math.max(0, x2 - x1).toFixed(1)}px`;
      el.style.height = `${Math.max(0, y2 - y1).toFixed(1)}px`;
    }
  });

  return null;
}

function GlowingLantern3D({
  position,
  scale = 1,
  lightIntensity = 2.4,
  hanging = false,
  chainLength = 0.45,
}) {
  const lightRef = useRef();
  const haloRef = useRef();
  const textures = getRoomTextures();

  useFrame((state) => {
    const flicker = Math.sin(state.clock.elapsedTime * 3.4 + position[0] * 1.7) * 0.22;
    if (lightRef.current) {
      lightRef.current.intensity = lightIntensity + flicker;
    }
    if (haloRef.current) {
      const s = 1.65 + flicker * 0.18;
      haloRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={position} scale={scale}>
      {/* Iron Hanging Chain / Ceiling Bracket */}
      {hanging && (
        <group position={[0, 0.36 + chainLength / 2, 0]}>
          <mesh>
            <boxGeometry args={[0.07, chainLength, 0.07]} />
            <meshStandardMaterial color="#1F1714" roughness={0.6} metalness={0.55} />
          </mesh>
          <mesh position={[0, chainLength / 2, 0]}>
            <boxGeometry args={[0.24, 0.08, 0.24]} />
            <meshStandardMaterial color="#2C201B" roughness={0.7} />
          </mesh>
        </group>
      )}

      {/* Stepped Pyramidal Roof Cap */}
      <mesh position={[0, 0.33, 0]} castShadow>
        <boxGeometry args={[0.52, 0.11, 0.52]} />
        <meshStandardMaterial color="#3A2215" roughness={0.74} />
      </mesh>
      <mesh position={[0, 0.41, 0]} castShadow>
        <boxGeometry args={[0.34, 0.08, 0.34]} />
        <meshStandardMaterial color="#24150D" roughness={0.78} />
      </mesh>

      {/* Glowing Amber Chamber & Inner Bright Flame Core */}
      <mesh>
        <boxGeometry args={[0.42, 0.5, 0.42]} />
        <meshStandardMaterial
          color="#FFB627"
          emissive="#FF8800"
          emissiveIntensity={2.1}
          roughness={0.25}
        />
      </mesh>
      <mesh>
        <boxGeometry args={[0.24, 0.32, 0.44]} />
        <meshBasicMaterial color="#FFF6CF" />
      </mesh>
      <mesh>
        <boxGeometry args={[0.44, 0.32, 0.24]} />
        <meshBasicMaterial color="#FFF6CF" />
      </mesh>

      {/* Dark Timber/Iron Frame Corner Posts & Cross Lattice */}
      {[
        [-0.22, -0.22],
        [0.22, -0.22],
        [-0.22, 0.22],
        [0.22, 0.22],
      ].map(([x, z], idx) => (
        <mesh key={idx} position={[x, 0, z]} castShadow>
          <boxGeometry args={[0.08, 0.58, 0.08]} />
          <meshStandardMaterial color="#241711" roughness={0.76} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.225]}>
        <boxGeometry args={[0.46, 0.055, 0.04]} />
        <meshStandardMaterial color="#2C1B13" roughness={0.76} />
      </mesh>
      <mesh position={[0, 0, 0.225]}>
        <boxGeometry args={[0.055, 0.52, 0.04]} />
        <meshStandardMaterial color="#2C1B13" roughness={0.76} />
      </mesh>

      {/* Bottom Stepped Wooden Base */}
      <mesh position={[0, -0.31, 0]} castShadow>
        <boxGeometry args={[0.56, 0.12, 0.56]} />
        <meshStandardMaterial color="#3A2215" roughness={0.74} />
      </mesh>

      {/* Soft Additive Warm Bloom Halo */}
      <mesh ref={haloRef} position={[0, 0, 0.35]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={textures?.softGlow || null}
          transparent
          opacity={0.58}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Warm Point Light Illuminating Nearby Wood, Shelves & Joysticks */}
      <pointLight
        ref={lightRef}
        position={[0, 0, 0.32]}
        color="#FFB347"
        distance={7.5}
        decay={1.65}
        intensity={lightIntensity}
      />
    </group>
  );
}

function VoxelWorkerFigurine3D({ position, rotationY = 0.26 }) {
  const groupRef = useRef();
  const textures = getRoomTextures();

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = rotationY + Math.sin(state.clock.elapsedTime * 1.35) * 0.05;
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]}>
      {/* Sturdy Work Boots */}
      {[-0.14, 0.14].map((x, idx) => (
        <group key={idx} position={[x, 0.1, 0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.21, 0.14, 0.3]} />
            <meshStandardMaterial color="#4A2714" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.075, 0]}>
            <boxGeometry args={[0.22, 0.04, 0.31]} />
            <meshStandardMaterial color="#24150D" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Denim Blue Trousers */}
      {[-0.14, 0.14].map((x, idx) => (
        <mesh key={idx} position={[x, 0.36, 0]} castShadow>
          <boxGeometry args={[0.2, 0.38, 0.23]} />
          <meshStandardMaterial color="#1E40AF" roughness={0.72} />
        </mesh>
      ))}

      {/* Dark Leather Belt & Gold Buckle */}
      <mesh position={[0, 0.56, 0]} castShadow>
        <boxGeometry args={[0.52, 0.08, 0.3]} />
        <meshStandardMaterial color="#3B1E10" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.56, 0.155]}>
        <boxGeometry args={[0.12, 0.07, 0.03]} />
        <meshStandardMaterial color="#FFC928" roughness={0.35} metalness={0.4} />
      </mesh>

      {/* Blue Work Shirt + Detailed Orange High-Vis Safety Vest */}
      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[0.5, 0.46, 0.28]} />
        <meshStandardMaterial color="#2563EB" roughness={0.68} />
      </mesh>
      {[-0.15, 0.15].map((x, idx) => (
        <group key={idx}>
          <mesh position={[x, 0.82, 0.015]} castShadow>
            <boxGeometry args={[0.18, 0.45, 0.31]} />
            <meshStandardMaterial color="#FF7A00" roughness={0.5} />
          </mesh>
          {/* Two Reflective Vest Stripes */}
          <mesh position={[x, 0.72, 0.175]}>
            <boxGeometry args={[0.17, 0.06, 0.02]} />
            <meshStandardMaterial color="#FDE047" roughness={0.35} />
          </mesh>
          <mesh position={[x, 0.9, 0.175]}>
            <boxGeometry args={[0.17, 0.05, 0.02]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Articulated Arms with Rolled Blue Sleeves & Hands */}
      {[-0.34, 0.34].map((x, idx) => (
        <group key={idx} position={[x, 0.82, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.34, 0.18]} />
            <meshStandardMaterial color="#1D4ED8" roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.24, 0.02]} castShadow>
            <boxGeometry args={[0.15, 0.16, 0.17]} />
            <meshStandardMaterial color="#F4BA8B" roughness={0.62} />
          </mesh>
        </group>
      ))}

      {/* Pixel-Textured Expressive Head */}
      <mesh position={[0, 1.28, 0]} castShadow>
        <boxGeometry args={[0.46, 0.44, 0.44]} />
        <meshStandardMaterial
          map={textures?.workerFace || null}
          color="#FFFFFF"
          roughness={0.6}
        />
      </mesh>
      {/* Back/Side Hair Cap */}
      <mesh position={[0, 1.32, -0.05]}>
        <boxGeometry args={[0.48, 0.34, 0.38]} />
        <meshStandardMaterial color="#5B321B" roughness={0.8} />
      </mesh>

      {/* Stepped Construction Yellow Hard Hat with Front Visor & Crown Ridge */}
      <mesh position={[0, 1.54, 0.03]} castShadow>
        <boxGeometry args={[0.52, 0.12, 0.54]} />
        <meshStandardMaterial color="#FFB81C" roughness={0.36} />
      </mesh>
      <mesh position={[0, 1.51, 0.29]} castShadow>
        <boxGeometry args={[0.48, 0.06, 0.14]} />
        <meshStandardMaterial color="#FFA000" roughness={0.38} />
      </mesh>
      <mesh position={[0, 1.65, 0]} castShadow>
        <boxGeometry args={[0.42, 0.13, 0.44]} />
        <meshStandardMaterial color="#FFD646" roughness={0.34} />
      </mesh>
      <mesh position={[0, 1.73, 0]} castShadow>
        <boxGeometry args={[0.14, 0.06, 0.42]} />
        <meshStandardMaterial color="#FFE97D" roughness={0.32} />
      </mesh>
    </group>
  );
}

function HangingVoxelVine({ position, clusters }) {
  const vineRef = useRef();
  const textures = getPixelTextures();

  useFrame((state) => {
    if (vineRef.current) {
      vineRef.current.rotation.z =
        Math.sin(state.clock.elapsedTime * 1.1 + position[0]) * 0.025;
    }
  });

  return (
    <group ref={vineRef} position={position}>
      {clusters.map((c, idx) => (
        <mesh key={idx} position={c.p} castShadow>
          <boxGeometry args={c.s} />
          <meshStandardMaterial
            map={textures?.leaves || null}
            color={c.c || '#FFFFFF'}
            roughness={0.84}
          />
        </mesh>
      ))}
    </group>
  );
}

function CenterCrtTelevision({ onToggleCrt, onToggleSound }) {
  const roomTex = getRoomTextures();
  const bezelMain = '#57444A';
  const bezelDark = '#36292D';
  const bezelRim = '#725D64';

  return (
    <group name="CenterCrtTelevision" position={[0, 0, 0]}>
      {/* Dark Ground Contact Shadow Under TV */}
      <mesh position={[0, -0.23, -0.18]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.2, 2.5]} />
        <meshBasicMaterial color="#180D08" transparent opacity={0.55} />
      </mesh>

      {/* Chunky Rubber TV Feet */}
      {[-2.45, 2.45].map((fx, idx) => (
        <group key={idx} position={[fx, -0.14, -0.15]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.85, 0.2, 1.45]} />
            <meshStandardMaterial color="#211718" roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.06, 0.48]}>
            <boxGeometry args={[0.78, 0.08, 0.55]} />
            <meshStandardMaterial color="#150E0F" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Main Deep CRT Cabinet Rear Body */}
      <mesh position={[0, 2.22, -0.72]} castShadow receiveShadow>
        <boxGeometry args={[6.68, 4.58, 1.65]} />
        <meshStandardMaterial
          map={roomTex?.crtCasing || null}
          color={bezelDark}
          roughness={0.72}
          metalness={0.14}
        />
      </mesh>

      {/* Top Console Cartridge Unit / Vent Deck */}
      <mesh position={[-0.22, 4.78, -0.42]} castShadow>
        <boxGeometry args={[2.35, 0.34, 1.08]} />
        <meshStandardMaterial
          map={roomTex?.crtCasing || null}
          color="#5E4A50"
          roughness={0.65}
        />
      </mesh>
      <mesh position={[-0.22, 4.96, -0.4]}>
        <boxGeometry args={[1.95, 0.08, 0.72]} />
        <meshStandardMaterial color="#3E2F34" roughness={0.7} />
      </mesh>

      {/* Stepped Outer CRT Frame & Voxel-Rounded Corners */}
      {/* Top Outer Bar */}
      <mesh position={[0, 4.44, 0.22]} castShadow receiveShadow>
        <boxGeometry args={[5.92, 0.44, 0.52]} />
        <meshStandardMaterial
          map={roomTex?.crtCasing || null}
          color={bezelMain}
          roughness={0.58}
        />
      </mesh>
      <mesh position={[0, 4.24, 0.37]}>
        <boxGeometry args={[5.82, 0.14, 0.24]} />
        <meshStandardMaterial color={bezelRim} roughness={0.54} />
      </mesh>

      {/* Left & Right Outer Pillars */}
      {[-3.18, 3.18].map((px, idx) => (
        <group key={idx} position={[px, 2.22, 0.22]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.48, 3.92, 0.52]} />
            <meshStandardMaterial
              map={roomTex?.crtCasing || null}
              color={bezelMain}
              roughness={0.58}
            />
          </mesh>
          <mesh position={[px < 0 ? 0.18 : -0.18, 0, 0.15]}>
            <boxGeometry args={[0.14, 3.88, 0.24]} />
            <meshStandardMaterial color={bezelRim} roughness={0.52} />
          </mesh>
        </group>
      ))}

      {/* Stepped Pixel-Curved CRT Corner Bevels (3-Tier Voxel Corner Silhouette) */}
      {[
        [-1, 1],
        [1, 1],
        [-1, -1],
        [1, -1],
      ].map(([sx, sy], idx) => {
        const cy = sy > 0 ? 4.35 : 0.12;
        return (
          <group key={idx}>
            <mesh position={[sx * 2.95, cy, 0.22]} castShadow>
              <boxGeometry args={[0.38, 0.36, 0.5]} />
              <meshStandardMaterial color={bezelMain} roughness={0.58} />
            </mesh>
            <mesh position={[sx * 3.12, cy - sy * 0.16, 0.22]} castShadow>
              <boxGeometry args={[0.34, 0.34, 0.48]} />
              <meshStandardMaterial color={bezelRim} roughness={0.55} />
            </mesh>
            <mesh position={[sx * 2.86, cy - sy * 0.08, 0.36]}>
              <boxGeometry args={[0.26, 0.22, 0.22]} />
              <meshStandardMaterial color={bezelDark} roughness={0.7} />
            </mesh>
          </group>
        );
      })}

      {/* Recessed Dark Inner Screen Shadow Liner */}
      <mesh position={[0, TV_CENTER_Y, 0.26]}>
        <boxGeometry args={[6.08, 4.08, 0.08]} />
        <meshStandardMaterial color="#1A1214" roughness={0.75} />
      </mesh>

      {/* Lower Control Chin Panel */}
      <mesh position={[0, 0.06, 0.25]} castShadow receiveShadow>
        <boxGeometry args={[6.74, 0.62, 0.56]} />
        <meshStandardMaterial
          map={roomTex?.crtCasing || null}
          color={bezelMain}
          roughness={0.58}
        />
      </mesh>
      <mesh position={[0, 0.34, 0.42]}>
        <boxGeometry args={[6.42, 0.09, 0.24]} />
        <meshStandardMaterial color={bezelRim} roughness={0.54} />
      </mesh>
      {/* Recessed Dark Front Chin Strip */}
      <mesh position={[0, 0.06, 0.51]}>
        <boxGeometry args={[6.28, 0.4, 0.06]} />
        <meshStandardMaterial color={bezelDark} roughness={0.72} />
      </mesh>

      {/* Center JCB DIGGER Plaque on TV Chin */}
      <mesh position={[0, 0.06, 0.545]}>
        <planeGeometry args={[1.82, 0.32]} />
        <meshBasicMaterial map={roomTex?.tvPlaque || null} />
      </mesh>

      {/* Left & Right Recessed Acoustic Speaker Grilles */}
      {[-2.44, 2.44].map((gx, idx) => (
        <mesh key={idx} position={[gx, 0.06, 0.545]}>
          <planeGeometry args={[0.68, 0.3]} />
          <meshBasicMaterial map={roomTex?.speakerGrille || null} />
        </mesh>
      ))}

      {/* Glowing Green Circular Power LEDs + Control Buttons on TV Chin */}
      <group position={[1.45, 0.06, 0.545]}>
        <mesh
          position={[0, 0, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSound();
          }}
        >
          <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
          <meshStandardMaterial color="#4ADE80" emissive="#22C55E" emissiveIntensity={2.2} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.38, 0.38]} />
          <meshBasicMaterial
            map={roomTex?.softGlow || null}
            color="#4ADE80"
            transparent
            opacity={0.7}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh
          position={[0.24, 0, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCrt();
          }}
        >
          <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
          <meshStandardMaterial color="#86EFAC" emissive="#4ADE80" emissiveIntensity={2.0} />
        </mesh>
        <mesh position={[0.24, 0, 0.03]}>
          <planeGeometry args={[0.36, 0.36]} />
          <meshBasicMaterial
            map={roomTex?.softGlow || null}
            color="#86EFAC"
            transparent
            opacity={0.65}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0.46, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.04, 12]} />
          <meshStandardMaterial color="#49393D" roughness={0.6} />
        </mesh>
      </group>
      <pointLight position={[1.55, 0.08, 0.8]} color="#4ADE80" distance={1.5} intensity={0.55} />

      {/* Warm Screen Spill Light Illuminating Carpet & Inner Joysticks */}
      <pointLight position={[0, 1.85, 2.2]} color="#FFE9B5" distance={8.5} intensity={1.05} />

      {/* LIVE 3D CONSTRUCTION WORLD INSIDE THE CRT SCREEN */}
      <mesh position={[0, TV_CENTER_Y, TV_SCREEN_Z]}>
        <planeGeometry args={[TV_SCREEN_W, TV_SCREEN_H]} />
        <meshBasicMaterial toneMapped={false}>
          <RenderTexture attach="map" width={1200} height={800} samples={2}>
            <TVPreviewCamera />
            <color attach="background" args={['#2793F2']} />
            <fog attach="fog" args={['#7CD6FF', 34, 88]} />
            <Lighting />
            <ConstructionSite previewMode />
            <group position={[-3.35, 0, 1.55]} rotation={[0, 0.86, 0]} scale={0.96}>
              <Excavator previewMode />
            </group>
          </RenderTexture>
        </meshBasicMaterial>
      </mesh>

      {/* Subtle Glossy CRT Glass Sheen */}
      <mesh position={[-1.4, TV_CENTER_Y + 0.8, TV_SCREEN_Z + 0.008]} rotation={[0, 0, -0.45]}>
        <planeGeometry args={[2.1, 4.8]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.035} depthWrite={false} />
      </mesh>
    </group>
  );
}

function ArcadeConsole3D({ position, rotation, side = 'left' }) {
  const textures = getRoomTextures();
  const stickRef = useRef();
  const [nudge, setNudge] = useState(0);
  const [activeBtn, setActiveBtn] = useState(-1);

  useFrame((_, delta) => {
    if (stickRef.current) {
      stickRef.current.rotation.z = THREE.MathUtils.lerp(
        stickRef.current.rotation.z,
        nudge,
        Math.min(1, delta * 12)
      );
    }
  });

  const triggerStick = (dir) => {
    soundEngine.playClick();
    setNudge(dir * 0.28);
    setTimeout(() => setNudge(0), 220);
  };

  const triggerBtn = (idx) => {
    soundEngine.playSelect();
    setActiveBtn(idx);
    setTimeout(() => setActiveBtn(-1), 180);
  };

  return (
    <group position={position} rotation={rotation}>
      {/* Contact Shadow Directly Beneath Arcade Console */}
      <mesh position={[0, -0.24, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.18, 16]} />
        <meshBasicMaterial color="#180D08" transparent opacity={0.58} />
      </mesh>

      {/* Dark Rubber Bottom Foot Base */}
      <mesh position={[0, -0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.98, 1.04, 0.09, 8]} />
        <meshStandardMaterial color="#1E1411" roughness={0.85} />
      </mesh>
      {/* Lower Burnt-Orange Stepped Skirt */}
      <mesh position={[0, -0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.94, 1.01, 0.22, 8]} />
        <meshStandardMaterial color="#EB7A00" roughness={0.44} />
      </mesh>
      {/* Middle Vibrant Construction Yellow Casing */}
      <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.88, 0.95, 0.14, 8]} />
        <meshStandardMaterial color="#FFC928" roughness={0.36} />
      </mesh>
      {/* Top Beveled Rim Lip */}
      <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.82, 0.88, 0.05, 8]} />
        <meshStandardMaterial color="#FFE26A" roughness={0.34} />
      </mesh>
      {/* Recessed Dark Charcoal Octagonal Control Well */}
      <mesh position={[0, 0.22, 0]} receiveShadow>
        <cylinderGeometry args={[0.72, 0.75, 0.05, 8]} />
        <meshStandardMaterial color="#2D2322" roughness={0.62} />
      </mesh>

      {/* Front Recessed Yellow Emblem Badge on Right Controller */}
      {side === 'right' && (
        <group position={[0, 0.01, 0.94]} rotation={[-0.22, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.52, 0.26, 0.04]} />
            <meshStandardMaterial color="#241A16" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.025]}>
            <planeGeometry args={[0.46, 0.21]} />
            <meshBasicMaterial map={textures?.miniLogo || null} />
          </mesh>
        </group>
      )}

      {/* Left Console: Shaped 3D Pixel D-Pad Arrows with Recessed Collars */}
      {side === 'left' && (
        <group position={[0, 0.25, 0.05]}>
          {[
            { p: [-0.36, 0, 0.02], rot: 0, dir: 1, c: '#CBD5E1' },
            { p: [0.36, 0, 0.02], rot: Math.PI, dir: -1, c: '#FFF5DC' },
            { p: [0, 0, 0.34], rot: Math.PI / 2, dir: 0.5, c: '#94A3B8' },
          ].map((b, i) => (
            <group
              key={i}
              position={b.p}
              rotation={[0, b.rot, 0]}
              onClick={(e) => {
                e.stopPropagation();
                triggerStick(b.dir);
              }}
            >
              <mesh position={[0, -0.01, 0]}>
                <boxGeometry args={[0.26, 0.03, 0.24]} />
                <meshStandardMaterial color="#1A1312" roughness={0.7} />
              </mesh>
              <mesh position={[0.03, 0.025, 0]} castShadow>
                <boxGeometry args={[0.14, 0.055, 0.1]} />
                <meshStandardMaterial color={b.c} roughness={0.35} />
              </mesh>
              <mesh position={[-0.05, 0.025, 0]} castShadow>
                <boxGeometry args={[0.1, 0.055, 0.2]} />
                <meshStandardMaterial color={b.c} roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Right Console: 4 Collared Colorful Arcade Buttons */}
      {side === 'right' && (
        <>
          {[
            { p: [-0.36, 0.25, 0.08], c: '#58B93D' },
            { p: [-0.15, 0.25, 0.31], c: '#FFC928' },
            { p: [0.15, 0.25, 0.31], c: '#EF4444' },
            { p: [0.36, 0.25, 0.08], c: '#39A9F5' },
          ].map((btn, i) => (
            <group key={i} position={[btn.p[0], btn.p[1], btn.p[2]]}>
              {/* Dark Socket Collar */}
              <mesh position={[0, -0.01, 0]}>
                <boxGeometry args={[0.23, 0.035, 0.23]} />
                <meshStandardMaterial color="#181210" roughness={0.7} />
              </mesh>
              {/* Beveled Push Cap */}
              <mesh
                position={[0, activeBtn === i ? 0.005 : 0.03, 0]}
                castShadow
                onClick={(e) => {
                  e.stopPropagation();
                  triggerBtn(i);
                }}
              >
                <boxGeometry args={[0.18, 0.08, 0.18]} />
                <meshStandardMaterial color={btn.c} roughness={0.3} />
              </mesh>
            </group>
          ))}
        </>
      )}

      {/* Dust Washer Ring & 3D Interactive Joystick with Stepped Yellow Ball-Top */}
      <group
        position={[0, 0.25, side === 'left' ? -0.06 : -0.14]}
        onClick={(e) => {
          e.stopPropagation();
          triggerStick(Math.random() > 0.5 ? 1 : -1);
        }}
      >
        {/* Dust Washer & Metal Socket */}
        <mesh position={[0, 0.01, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.2, 0.04, 8]} />
          <meshStandardMaterial color="#1C1513" roughness={0.55} />
        </mesh>
        <group ref={stickRef}>
          {/* Steel/Dark Shaft */}
          <mesh position={[0, 0.26, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.065, 0.52, 8]} />
            <meshStandardMaterial color="#241A16" roughness={0.48} metalness={0.35} />
          </mesh>
          {/* Main Octagonal Ball-Top */}
          <mesh position={[0, 0.58, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.19, 0.24, 8]} />
            <meshStandardMaterial color="#FFC928" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.71, 0]}>
            <cylinderGeometry args={[0.13, 0.2, 0.06, 8]} />
            <meshStandardMaterial color="#FFE878" roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.19, 0.12, 0.05, 8]} />
            <meshStandardMaterial color="#EB7A00" roughness={0.36} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function ArcadeRoomEnvironment({ onToggleCrt, onToggleSound }) {
  const roomTex = getRoomTextures();
  const pxTex = getPixelTextures();

  return (
    <group name="ArcadeGamingRoom">
      {/* Rich Warm Arcade Room Lighting + Daylight Window Key + Cool Fill */}
      <ambientLight intensity={0.78} color="#FFE4BD" />
      <hemisphereLight args={['#94DCFF', '#7A3E1D', 0.85]} />
      <directionalLight
        position={[-7.8, 6.8, 6.2]}
        intensity={1.95}
        color="#FFF1C2"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={8}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
      />
      {/* Cool Sky Daylight Fill From Left Window */}
      <pointLight position={[-4.5, 3.6, 0.4]} color="#7AD4FF" distance={7.5} intensity={1.1} />

      {/* Warm Plank Wooden Back Wall with Bump Relief */}
      <mesh position={[0, 2.8, -1.85]} receiveShadow>
        <planeGeometry args={[24, 12]} />
        <meshStandardMaterial
          map={roomTex?.woodWall || null}
          bumpMap={roomTex?.woodWallBump || null}
          bumpScale={0.04}
          color="#FFFFFF"
          roughness={0.84}
        />
      </mesh>
      {/* Heavy Timber Ceiling Beam & Corner Pilasters */}
      <mesh position={[0, 5.45, -1.25]} castShadow receiveShadow>
        <boxGeometry args={[18, 0.68, 1.2]} />
        <meshStandardMaterial color="#4A2715" roughness={0.82} />
      </mesh>
      <mesh position={[0, 5.08, -1.3]}>
        <boxGeometry args={[18, 0.14, 1.0]} />
        <meshStandardMaterial color="#2E160B" roughness={0.85} />
      </mesh>
      {/* Rear Wainscoting Molding Rail Behind Desk */}
      <mesh position={[0, 0.42, -1.78]} receiveShadow>
        <boxGeometry args={[18, 0.22, 0.14]} />
        <meshStandardMaterial color="#4A2715" roughness={0.8} />
      </mesh>

      {/* Warm Wooden Tabletop / Desk Floor */}
      <mesh position={[0, -0.26, 1.65]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 9.5]} />
        <meshStandardMaterial map={roomTex?.woodDesk || null} color="#FFFFFF" roughness={0.78} />
      </mesh>

      {/* Foreground 3D Thick Woven Crimson/Orange/Gold Pixel Rug */}
      <group position={[0, -0.23, 2.08]}>
        <mesh position={[0, -0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.75, 2.28]} />
          <meshBasicMaterial color="#180C07" transparent opacity={0.5} />
        </mesh>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[4.5, 0.055, 2.12]} />
          <meshStandardMaterial
            map={roomTex?.carpet || null}
            bumpMap={roomTex?.carpetBump || null}
            bumpScale={0.025}
            color="#FFFFFF"
            roughness={0.94}
          />
        </mesh>
      </group>

      {/* LEFT SIDE: Angled Wood Wall + 3D Sunlit Window + Shelf + Plant + Worker + Outer Lantern */}
      <group position={[-4.35, 0, -0.05]} rotation={[0, 0.34, 0]}>
        <mesh position={[-0.35, 2.8, -1.0]} receiveShadow>
          <boxGeometry args={[3.9, 10, 0.32]} />
          <meshStandardMaterial
            map={roomTex?.woodWall || null}
            bumpMap={roomTex?.woodWallBump || null}
            bumpScale={0.04}
            color="#F0C7A1"
            roughness={0.84}
          />
        </mesh>

        {/* Sunlit Recessed 3D Window + Real Voxel Outdoor Landscape */}
        <group position={[-0.08, 3.38, -0.78]}>
          {/* Outdoor Sky */}
          <mesh position={[0, 0, -0.25]}>
            <planeGeometry args={[2.35, 2.55]} />
            <meshBasicMaterial map={pxTex?.skyGradient || null} />
          </mesh>
          {/* Outdoor Clouds */}
          <mesh position={[-0.45, 0.62, -0.18]}>
            <boxGeometry args={[0.72, 0.22, 0.08]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0.45, 0.35, -0.18]}>
            <boxGeometry args={[0.58, 0.18, 0.08]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          {/* Outdoor Sunlit Voxel Trees & Hills */}
          <mesh position={[0, -0.82, -0.16]}>
            <boxGeometry args={[2.35, 0.72, 0.1]} />
            <meshBasicMaterial color="#58B93D" />
          </mesh>
          <mesh position={[-0.55, -0.35, -0.12]}>
            <boxGeometry args={[0.24, 0.62, 0.1]} />
            <meshBasicMaterial color="#6B3E21" />
          </mesh>
          <mesh position={[-0.55, 0.04, -0.1]}>
            <boxGeometry args={[0.82, 0.65, 0.15]} />
            <meshBasicMaterial map={pxTex?.leaves || null} color="#A6F27F" />
          </mesh>
          <mesh position={[0.48, -0.2, -0.14]}>
            <boxGeometry args={[0.92, 0.72, 0.15]} />
            <meshBasicMaterial map={pxTex?.leaves || null} color="#8CE668" />
          </mesh>

          {/* Subtle Window Glass Glare */}
          <mesh position={[0, 0, 0.01]}>
            <planeGeometry args={[2.2, 2.4]} />
            <meshBasicMaterial color="#A5E3FF" transparent opacity={0.12} depthWrite={false} />
          </mesh>

          {/* 3D Wooden Mullions & Outer Trim Frame */}
          <mesh position={[0, 0, 0.05]} castShadow>
            <boxGeometry args={[0.14, 2.42, 0.16]} />
            <meshStandardMaterial color="#4A2816" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.08, 0.05]} castShadow>
            <boxGeometry args={[2.24, 0.14, 0.16]} />
            <meshStandardMaterial color="#4A2816" roughness={0.78} />
          </mesh>
          <mesh position={[0, 1.24, 0.07]} castShadow>
            <boxGeometry args={[2.44, 0.2, 0.22]} />
            <meshStandardMaterial color="#3A1E10" roughness={0.8} />
          </mesh>
          <mesh position={[0, -1.24, 0.07]} castShadow>
            <boxGeometry args={[2.52, 0.22, 0.28]} />
            <meshStandardMaterial color="#3A1E10" roughness={0.8} />
          </mesh>
          <mesh position={[-1.12, 0, 0.07]} castShadow>
            <boxGeometry args={[0.2, 2.5, 0.22]} />
            <meshStandardMaterial color="#3A1E10" roughness={0.8} />
          </mesh>
          <mesh position={[1.12, 0, 0.07]} castShadow>
            <boxGeometry args={[0.2, 2.5, 0.22]} />
            <meshStandardMaterial color="#3A1E10" roughness={0.8} />
          </mesh>

          {/* Diagonal Warm Golden Sunbeam Shafts Streaming Into Room */}
          <mesh position={[1.25, -0.78, 0.88]} rotation={[0.14, 0.2, -0.48]}>
            <planeGeometry args={[1.95, 3.6]} />
            <meshBasicMaterial
              color="#FFF0BC"
              transparent
              opacity={0.15}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0.75, -1.05, 0.65]} rotation={[0.12, 0.18, -0.52]}>
            <planeGeometry args={[1.1, 3.2]} />
            <meshBasicMaterial
              color="#FFE28A"
              transparent
              opacity={0.12}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        {/* Bracketed Left Wooden Shelf Pedestal */}
        <group position={[0.05, 1.12, -0.15]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.25, 0.34, 1.25]} />
            <meshStandardMaterial
              map={roomTex?.woodDesk || null}
              color="#D99866"
              roughness={0.74}
            />
          </mesh>
          <mesh position={[-0.75, -0.3, -0.35]} castShadow>
            <boxGeometry args={[0.22, 0.34, 0.55]} />
            <meshStandardMaterial color="#59311A" roughness={0.8} />
          </mesh>
          <mesh position={[0.75, -0.3, -0.35]} castShadow>
            <boxGeometry args={[0.22, 0.34, 0.55]} />
            <meshStandardMaterial color="#59311A" roughness={0.8} />
          </mesh>
        </group>

        {/* Detailed Potted Voxel Plant with Multi-Shade Leaf Clusters */}
        <group position={[-0.56, 1.46, 0.12]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.32, 0.38]} />
            <meshStandardMaterial color="#B55026" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.44, 0.08, 0.44]} />
            <meshStandardMaterial color="#C86032" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow>
            <boxGeometry args={[0.44, 0.36, 0.44]} />
            <meshStandardMaterial map={pxTex?.leaves || null} color="#58B93D" roughness={0.84} />
          </mesh>
          <mesh position={[-0.14, 0.54, 0.1]} castShadow>
            <boxGeometry args={[0.26, 0.28, 0.26]} />
            <meshStandardMaterial map={pxTex?.leaves || null} color="#82DC60" roughness={0.84} />
          </mesh>
          <mesh position={[0.16, 0.46, -0.06]} castShadow>
            <boxGeometry args={[0.26, 0.24, 0.26]} />
            <meshStandardMaterial map={pxTex?.leaves || null} color="#479C2E" roughness={0.84} />
          </mesh>
        </group>

        {/* Detailed 3D Voxel Construction Worker Figurine */}
        <VoxelWorkerFigurine3D position={[0.38, 1.3, 0.16]} rotationY={0.26} />

        {/* Left Outer Desk Glowing Lantern (Visibly Flanking Left of Left Joystick) */}
        <GlowingLantern3D position={[-0.78, 0.24, 0.72]} scale={1.08} lightIntensity={2.65} />
      </group>

      {/* RIGHT SIDE: Bookcase Shelves, Green Mascot, Books, Gold Trophy, Art, Headphones & Outer Lantern */}
      <group position={[4.38, 0, -0.05]} rotation={[0, -0.36, 0]}>
        <mesh position={[0.35, 2.8, -1.0]} receiveShadow>
          <boxGeometry args={[3.9, 10, 0.32]} />
          <meshStandardMaterial
            map={roomTex?.woodWall || null}
            bumpMap={roomTex?.woodWallBump || null}
            bumpScale={0.04}
            color="#F0C7A1"
            roughness={0.84}
          />
        </mesh>

        {/* Wooden Bookcase Upright Frame */}
        <mesh position={[1.08, 3.35, -0.45]} castShadow>
          <boxGeometry args={[0.18, 2.2, 0.92]} />
          <meshStandardMaterial color="#59311A" roughness={0.78} />
        </mesh>

        {/* Top Wooden Shelf */}
        <mesh position={[0.02, 3.74, -0.45]} castShadow receiveShadow>
          <boxGeometry args={[2.28, 0.18, 0.92]} />
          <meshStandardMaterial map={roomTex?.woodDesk || null} color="#BD7B4D" roughness={0.74} />
        </mesh>
        {/* Mossy Textured Green Creeper-Style Voxel Mascot on Top Shelf */}
        <mesh position={[0.28, 4.11, -0.35]} rotation={[0, -0.24, 0]} castShadow>
          <boxGeometry args={[0.56, 0.56, 0.56]} />
          <meshStandardMaterial
            map={roomTex?.creeperFace || null}
            color="#FFFFFF"
            roughness={0.7}
          />
        </mesh>
        {/* Decorative Mini Red & Blue Stack on Left of Top Shelf */}
        <mesh position={[-0.45, 4.02, -0.38]} rotation={[0, 0, -0.18]} castShadow>
          <boxGeometry args={[0.16, 0.44, 0.4]} />
          <meshStandardMaterial color="#DC2626" roughness={0.62} />
        </mesh>

        {/* Second Wooden Shelf (Books + Gold Trophy) */}
        <mesh position={[0.02, 2.74, -0.45]} castShadow receiveShadow>
          <boxGeometry args={[2.28, 0.18, 0.92]} />
          <meshStandardMaterial map={roomTex?.woodDesk || null} color="#BD7B4D" roughness={0.74} />
        </mesh>
        {/* Detailed Standing Hardcover Books with Gold Spine Trim */}
        {[
          { x: -0.78, h: 0.64, w: 0.17, c: '#1E40AF', band: '#60A5FA' },
          { x: -0.57, h: 0.72, w: 0.18, c: '#15803D', band: '#86EFAC' },
          { x: -0.35, h: 0.76, w: 0.18, c: '#B91C1C', band: '#FCD34D' },
          { x: -0.14, h: 0.6, w: 0.16, c: '#D97706', band: '#FEF08A' },
        ].map((b, i) => (
          <group key={i} position={[b.x, 2.83 + b.h / 2, -0.36]}>
            <mesh castShadow>
              <boxGeometry args={[b.w, b.h, 0.44]} />
              <meshStandardMaterial color={b.c} roughness={0.58} />
            </mesh>
            <mesh position={[0, b.h * 0.24, 0.225]}>
              <boxGeometry args={[b.w * 0.82, 0.06, 0.02]} />
              <meshStandardMaterial color={b.band} roughness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Gleaming Stepped 3D Gold Voxel Trophy Cup */}
        <group position={[0.42, 2.84, -0.34]}>
          <mesh position={[0, 0.07, 0]} castShadow>
            <boxGeometry args={[0.42, 0.14, 0.42]} />
            <meshStandardMaterial color="#3B1E10" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.16, 0.2, 0.16]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.24} metalness={0.58} />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.46, 0.32, 0.46]} />
            <meshStandardMaterial color="#FFD23F" roughness={0.2} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <boxGeometry args={[0.52, 0.07, 0.52]} />
            <meshStandardMaterial color="#FFE878" roughness={0.18} metalness={0.65} />
          </mesh>
          {/* Left & Right Curved Trophy Handles */}
          {[-0.29, 0.29].map((hx, idx) => (
            <group key={idx} position={[hx, 0.46, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.12, 0.22, 0.12]} />
                <meshStandardMaterial color="#FF9F1C" roughness={0.25} metalness={0.55} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Deep Framed Excavator Pixel Illustration on Right Wall */}
        <group position={[0.35, 1.72, -0.66]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.26, 1.08, 0.14]} />
            <meshStandardMaterial color="#4A2715" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[1.08, 0.9, 0.06]} />
            <meshStandardMaterial color="#2D160B" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0, 0.078]}>
            <planeGeometry args={[1.0, 0.82]} />
            <meshBasicMaterial map={roomTex?.framedArt || null} />
          </mesh>
        </group>

        {/* Clearly Visible Hanging Retro Headphones + Wall Peg + Cord */}
        <group position={[-0.56, 1.44, -0.45]} rotation={[0, 0.12, 0]}>
          {/* Wooden Peg */}
          <mesh position={[0, 0.28, -0.14]} castShadow>
            <boxGeometry args={[0.12, 0.1, 0.22]} />
            <meshStandardMaterial color="#7C4424" roughness={0.78} />
          </mesh>
          {/* Padded Headband */}
          <mesh position={[0, 0.26, 0]} castShadow>
            <boxGeometry args={[0.48, 0.11, 0.18]} />
            <meshStandardMaterial color="#231917" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.33, 0]}>
            <boxGeometry args={[0.36, 0.06, 0.14]} />
            <meshStandardMaterial color="#3F312D" roughness={0.5} />
          </mesh>
          {/* Left & Right Earcups with Gold Trim */}
          {[-0.24, 0.24].map((ex, idx) => (
            <group key={idx} position={[ex, -0.02, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.18, 0.38, 0.26]} />
                <meshStandardMaterial color="#2B211E" roughness={0.52} />
              </mesh>
              <mesh position={[ex < 0 ? -0.095 : 0.095, 0, 0]}>
                <boxGeometry args={[0.03, 0.24, 0.16]} />
                <meshStandardMaterial color="#FFC928" roughness={0.35} />
              </mesh>
            </group>
          ))}
          {/* Dangling Cable */}
          <mesh position={[-0.24, -0.44, 0.04]}>
            <boxGeometry args={[0.04, 0.5, 0.04]} />
            <meshStandardMaterial color="#181210" roughness={0.8} />
          </mesh>
        </group>

        {/* Right Outer Desk Glowing Lantern (Visibly Flanking Right of Right Joystick) */}
        <GlowingLantern3D position={[0.78, 0.24, 0.72]} scale={1.08} lightIntensity={2.65} />
      </group>

      {/* Top Ceiling Glowing Lanterns Mounted Cleanly Above Left & Right TV Corners */}
      <GlowingLantern3D
        position={[-2.08, 4.92, 0.1]}
        scale={0.95}
        lightIntensity={2.2}
        hanging
        chainLength={0.42}
      />
      <GlowingLantern3D
        position={[2.08, 4.92, 0.1]}
        scale={0.95}
        lightIntensity={2.2}
        hanging
        chainLength={0.42}
      />

      {/* Organic Cascading Voxel Leaf Vines Framing Window & Right Wall */}
      <HangingVoxelVine
        position={[-4.5, 5.2, 0.2]}
        clusters={[
          { p: [0, 0, 0], s: [0.34, 0.34, 0.24], c: '#58B93D' },
          { p: [0.16, -0.32, 0.04], s: [0.28, 0.3, 0.22], c: '#72D153' },
          { p: [-0.08, -0.62, 0.02], s: [0.24, 0.28, 0.2], c: '#44942C' },
          { p: [0.06, -0.92, 0.05], s: [0.22, 0.24, 0.18], c: '#67C84A' },
          { p: [-0.04, -1.2, 0.02], s: [0.18, 0.22, 0.16], c: '#44942C' },
        ]}
      />
      <HangingVoxelVine
        position={[-3.38, 5.25, -0.05]}
        clusters={[
          { p: [0, 0, 0], s: [0.28, 0.3, 0.22], c: '#44942C' },
          { p: [0.12, -0.32, 0.02], s: [0.24, 0.28, 0.2], c: '#67C84A' },
          { p: [-0.05, -0.6, 0.04], s: [0.2, 0.24, 0.18], c: '#82DC60' },
        ]}
      />
      <HangingVoxelVine
        position={[3.42, 5.25, -0.02]}
        clusters={[
          { p: [0, 0, 0], s: [0.3, 0.32, 0.22], c: '#58B93D' },
          { p: [-0.14, -0.32, 0.04], s: [0.26, 0.28, 0.2], c: '#44942C' },
          { p: [0.08, -0.62, 0.02], s: [0.24, 0.26, 0.18], c: '#72D153' },
          { p: [-0.04, -0.94, 0.04], s: [0.2, 0.24, 0.16], c: '#44942C' },
          { p: [0.06, -1.22, 0.02], s: [0.18, 0.22, 0.16], c: '#67C84A' },
        ]}
      />
      <HangingVoxelVine
        position={[4.42, 5.2, 0.22]}
        clusters={[
          { p: [0, 0, 0], s: [0.32, 0.32, 0.22], c: '#44942C' },
          { p: [-0.12, -0.32, 0.04], s: [0.26, 0.28, 0.2], c: '#67C84A' },
          { p: [0.06, -0.64, 0.02], s: [0.2, 0.24, 0.18], c: '#82DC60' },
        ]}
      />

      {/* Central Dimensional 3D CRT Television */}
      <CenterCrtTelevision onToggleCrt={onToggleCrt} onToggleSound={onToggleSound} />

      {/* Foreground Left & Right Chunky 3D Arcade Consoles */}
      <group scale={0.9} position={[-3.38, 0.04, 1.88]}>
        <ArcadeConsole3D side="left" position={[0, 0, 0]} rotation={[0.28, 0.36, 0]} />
      </group>
      <group scale={0.9} position={[3.38, 0.04, 1.88]}>
        <ArcadeConsole3D side="right" position={[0, 0, 0]} rotation={[0.28, -0.36, 0]} />
      </group>
    </group>
  );
}

export function ArcadeRoomScene({ overlayRef, onToggleCrt, onToggleSound }) {
  const pointerRef = useRef({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    pointerRef.current.y = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        pointerRef.current.x = 0;
        pointerRef.current.y = 0;
      }}
      className="absolute inset-0 bg-[#3B2214]"
    >
      <Canvas
        shadows="soft"
        dpr={[1, 1.75]}
        camera={{ position: [0, 2.08, 9.2], fov: 38, near: 0.1, far: 80 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        className="w-full h-full"
      >
        <color attach="background" args={['#3B2214']} />
        <RoomCameraRig pointerRef={pointerRef} overlayRef={overlayRef} />
        <ArcadeRoomEnvironment onToggleCrt={onToggleCrt} onToggleSound={onToggleSound} />
      </Canvas>
    </div>
  );
}
