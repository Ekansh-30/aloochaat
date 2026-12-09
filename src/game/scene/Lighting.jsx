import React from 'react';

export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.45} />
      <hemisphereLight args={['#dbeafe', '#4a3b2c', 0.55]} />
      <directionalLight
        position={[10, 14, 8]}
        intensity={1.6}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={35}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-8, 6, -6]} intensity={0.35} color="#fde68a" />
    </>
  );
}
