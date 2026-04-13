import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { socket } from '../socket';

interface UserData {
  id: string;
  room: string;
  avatarColor: string;
  position: [number, number, number];
  rotation: [number, number, number];
}

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url, true);
  return <primitive object={scene} />;
}

// Low poly avatar
function Avatar({ user }: { user: UserData }) {
  return (
    <group position={user.position} rotation={user.rotation}>
      {/* Head */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.3, 0.3, 0.3]} />
        <meshStandardMaterial color={user.avatarColor} />
      </mesh>
      {/* Eyes to indicate forward direction */}
      <mesh position={[0.08, 0.05, 0.16]}>
        <boxGeometry args={[0.05, 0.05, 0.05]} />
        <meshBasicMaterial color="black" />
      </mesh>
      <mesh position={[-0.08, 0.05, 0.16]}>
        <boxGeometry args={[0.05, 0.05, 0.05]} />
        <meshBasicMaterial color="black" />
      </mesh>
    </group>
  );
}

export default function Scene({ users, modelUrl }: { users: UserData[]; modelUrl: string | null }) {
  const { camera } = useThree();
  const lastEmitTime = useRef(0);

  // Sync camera position
  useFrame(() => {
    const now = performance.now();
    // Throttle emit to ~30fps
    if (now - lastEmitTime.current > 33) {
      lastEmitTime.current = now;

      // In WebXR, the camera position represents the headset's position
      const pos = camera.position;
      const rot = camera.rotation;

      // Ensure socket is connected before emitting
      if (socket.connected) {
        socket.emit('move', { 
          position: [pos.x, pos.y, pos.z], 
          rotation: [rot.x, rot.y, rot.z] 
        });
      }
    }
  });

  return (
    <group>
      {modelUrl && (
        <group position={[0, 0, 0]}>
          <Model url={modelUrl} />
        </group>
      )}
      
      {/* Render other users. Filter out self just in case */}
      {users.filter(u => u.id !== socket.id).map(user => (
        <Avatar key={user.id} user={user} />
      ))}
    </group>
  );
}
