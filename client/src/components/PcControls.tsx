import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls, Html } from '@react-three/drei';
import * as THREE from 'three';

export default function PcControls() {
  const { camera } = useThree();
  const moveState = useRef({ forward: false, backward: false, left: false, right: false });
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp': moveState.current.forward = true; break;
        case 'KeyS':
        case 'ArrowDown': moveState.current.backward = true; break;
        case 'KeyA':
        case 'ArrowLeft': moveState.current.left = true; break;
        case 'KeyD':
        case 'ArrowRight': moveState.current.right = true; break;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp': moveState.current.forward = false; break;
        case 'KeyS':
        case 'ArrowDown': moveState.current.backward = false; break;
        case 'KeyA':
        case 'ArrowLeft': moveState.current.left = false; break;
        case 'KeyD':
        case 'ArrowRight': moveState.current.right = false; break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const velocity = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    if (!isLocked) return;

    const speed = 5.0;
    velocity.current.set(0, 0, 0);
    direction.current.set(0, 0, 0);

    if (moveState.current.forward) direction.current.z -= 1;
    if (moveState.current.backward) direction.current.z += 1;
    if (moveState.current.left) direction.current.x -= 1;
    if (moveState.current.right) direction.current.x += 1;

    if (direction.current.lengthSq() > 0) {
      direction.current.normalize();
      velocity.current.copy(direction.current).multiplyScalar(speed * delta);
      
      // Move strictly in the horizontal plane (ignore pitch)
      const euler = new THREE.Euler(0, camera.rotation.y, 0, 'YXZ');
      const v = velocity.current.clone().applyEuler(euler);
      
      camera.position.add(v);
    }
  });

  return (
    <>
      <PointerLockControls 
        onLock={() => setIsLocked(true)} 
        onUnlock={() => setIsLocked(false)} 
        makeDefault 
      />
      {!isLocked && (
        <Html center zIndexRange={[100, 0]}>
          <div className="bg-black/60 text-white px-6 py-4 rounded-xl text-center backdrop-blur shadow-2xl pointer-events-none transform -translate-y-1/2 w-80">
            <h3 className="font-bold text-lg mb-2">PC Controls</h3>
            <p className="text-sm text-gray-300 mb-1">🖱️ Click anywhere to look around</p>
            <p className="text-sm text-gray-300 mb-1">⌨️ WASD or Arrows to move</p>
            <p className="text-sm text-gray-400 mt-3 text-xs border-t border-white/20 pt-2">Press ESC to unlock cursor (menus)</p>
          </div>
        </Html>
      )}
    </>
  );
}
