import { io } from "socket.io-client";

// In development, this points to our local express server running on port 3001
// In production, this would be relative or injected via env vars
const SERVER_URL = import.meta.env.VITE_SERVER_URL || `http://${window.location.hostname}:3001`;

export const socket = io(SERVER_URL, {
  autoConnect: false, // We connect when entering a room
});
