import React, { useEffect } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';

export function GameCamera({ previewMode = false }) {
  const { camera } = useThree();

  useEffect(() => {
    if (!previewMode) {
      camera.position.set(0, 6.8, 10.6);
      camera.lookAt(0, 1.1, 1.6);
    }
  }, [camera, previewMode]);

  useFrame((state) => {
    if (previewMode) {
      const t = state.clock.elapsedTime * 0.25;
      camera.position.set(Math.sin(t) * 6.5, 4.2, Math.cos(t) * 6.5);
      camera.lookAt(0, 1.1, 0.5);
    }
  });

  if (previewMode) return null;

  return (
    <OrbitControls
      enablePan={false}
      enableZoom={true}
      minDistance={7}
      maxDistance={15}
      minPolarAngle={Math.PI * 0.15}
      maxPolarAngle={Math.PI * 0.44}
      target={[0, 1.1, 1.6]}
    />
  );
}
