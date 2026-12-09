import { Canvas } from '@react-three/fiber';
import { Excavator } from '../excavator/Excavator';
import { ConstructionSite } from './ConstructionSite';
import { GameCamera } from './GameCamera';
import { Lighting } from './Lighting';
import { ParticleEffects } from './ParticleEffects';

export function GameScene({ previewMode = false }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 6.4, 10.2], fov: 45, near: 0.1, far: 120 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      className="w-full h-full"
    >
      <color attach="background" args={['#39A9F5']} />
      <fog attach="fog" args={['#7DD3FC', 28, 72]} />
      <Lighting />
      <GameCamera previewMode={previewMode} />
      <ConstructionSite previewMode={previewMode} />
      <Excavator previewMode={previewMode} />
      {!previewMode && <ParticleEffects />}
    </Canvas>
  );
}
