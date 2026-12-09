import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Excavator } from '../excavator/Excavator';
import { ConstructionSite } from './ConstructionSite';
import { GameCamera } from './GameCamera';
import { Lighting } from './Lighting';

export function GameScene({ previewMode = false }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 6.8, 10.6], fov: 45, near: 0.1, far: 100 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      className="w-full h-full"
    >
      <color attach="background" args={['#1a202c']} />
      <fog attach="fog" args={['#1a202c', 18, 45]} />
      <Lighting />
      <GameCamera previewMode={previewMode} />
      <ConstructionSite previewMode={previewMode} />
      <Excavator previewMode={previewMode} />
    </Canvas>
  );
}
