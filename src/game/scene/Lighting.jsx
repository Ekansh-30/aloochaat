export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.78} color="#FFF7E2" />
      <hemisphereLight args={['#8FD8FF', '#9B5E2E', 0.92]} />
      <directionalLight
        position={[11, 17, 11]}
        intensity={2.15}
        color="#FFF3C8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-11, 9, -6]} intensity={0.72} color="#B8E7FF" />
    </>
  );
}
