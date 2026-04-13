import { useState } from 'react';
import Landing from './components/Landing';
import Room from './components/Room';

export default function App() {
  const [roomId, setRoomId] = useState<string | null>(null);

  if (roomId) {
    return <Room roomId={roomId} onLeave={() => setRoomId(null)} />;
  }

  return <Landing onJoin={(id) => setRoomId(id)} />;
}
