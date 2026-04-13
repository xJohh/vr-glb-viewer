import { useEffect, useState, useRef } from 'react';
import { socket } from '../socket';
import { XR, createXRStore } from '@react-three/xr';
import { Canvas } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import Scene from './Scene';
import PcControls from './PcControls';

const store = createXRStore();

interface UserData {
  id: string;
  room: string;
  avatarColor: string;
  position: [number, number, number];
  rotation: [number, number, number];
}

export default function Room({ roomId, onLeave }: { roomId: string; onLeave: () => void }) {
  const [users, setUsers] = useState<UserData[]>([]);
  const [modelUrl, setModelUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    socket.connect();
    socket.emit('join_room', roomId);

    socket.on('room_state', (state) => {
      if (state.modelUrl) setModelUrl(state.modelUrl);
      setUsers(state.users);
    });

    socket.on('model_loaded', (url) => {
      setModelUrl(url);
    });

    socket.on('user_joined', (user) => {
      setUsers((prev) => [...prev, user]);
    });

    socket.on('user_moved', ({ id, position, rotation }) => {
      setUsers((prev) => prev.map((u) => u.id === id ? { ...u, position, rotation } : u));
    });

    socket.on('user_left', (id) => {
      setUsers((prev) => prev.filter((u) => u.id !== id));
    });

    return () => {
      socket.off('room_state');
      socket.off('model_loaded');
      socket.off('user_joined');
      socket.off('user_moved');
      socket.off('user_left');
      socket.disconnect();
    };
  }, [roomId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('model', file);

    try {
      const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";
      const res = await fetch(`${SERVER_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        const fullUrl = `${SERVER_URL}${data.url}`;
        setModelUrl(fullUrl);
        socket.emit('load_model', { roomId, url: fullUrl });
      }
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full h-screen relative bg-gray-900">
      <div className="absolute top-4 left-4 z-10 flex gap-4">
        <button 
          onClick={onLeave}
          className="bg-white/10 hover:bg-white/20 backdrop-blur text-white px-4 py-2 rounded-lg text-sm font-medium border border-white/10 transition-colors"
        >
          &larr; Leave Room
        </button>
        <div className="bg-black/40 backdrop-blur text-white px-4 py-2 rounded-lg text-sm font-medium border border-white/10 flex items-center gap-2 tracking-widest font-mono">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          {roomId}
        </div>
      </div>

      <div className="absolute bottom-4 left-4 z-10">
        <input 
          type="file" 
          accept=".glb,.gltf" 
          className="hidden" 
          ref={fileInputRef} 
          onChange={handleUpload}
        />
        <button 
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-medium shadow-lg transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          {uploading ? 'Uploading...' : 'Upload GLB'}
        </button>
      </div>

      <div className="absolute bottom-4 right-4 z-10">
        <button 
          onClick={() => store.enterVR()}
          className="bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur text-white font-medium rounded-lg px-6 py-3 transition-colors"
        >
          Enter VR
        </button>
      </div>

      <Canvas camera={{ position: [0, 1.6, 3] }}>
        <XR store={store}>
          <color attach="background" args={['#111827']} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[10, 10, 10]} intensity={1} castShadow />
          <Environment preset="city" />
          
          <Scene users={users} modelUrl={modelUrl} />
          
          <PcControls />
          <gridHelper args={[20, 20, '#ffffff', '#444444']} />
        </XR>
      </Canvas>
    </div>
  );
}
