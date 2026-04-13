import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import multer from "multer";
import cors from "cors";
import path from "path";
import fs from "fs";

const app = express();
const httpServer = createServer(app);

// Allow any origin for simplicity in development
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

const UPLOAD_DIR = path.join(__dirname, "../uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR);
}

// Serve uploaded files statically
app.use("/uploads", express.static(UPLOAD_DIR));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    // Generate unique name
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Upload Endpoint
app.post("/api/upload", upload.single("model"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

// Multiplayer Session State
interface User {
  id: string;
  room: string;
  avatarColor: string;
  position: [number, number, number];
  rotation: [number, number, number];
}

const users: Map<string, User> = new Map();
const rooms: Map<string, { currentModelUrl: string | null }> = new Map();

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join_room", (roomId: string) => {
    socket.join(roomId);
    
    // Assign a random avatar color
    const colors = ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff"];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];
    
    users.set(socket.id, {
      id: socket.id,
      room: roomId,
      avatarColor,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
    });

    if (!rooms.has(roomId)) {
      rooms.set(roomId, { currentModelUrl: null });
    }

    // Send current room state to the user
    socket.emit("room_state", {
      modelUrl: rooms.get(roomId)?.currentModelUrl || null,
      users: Array.from(users.values()).filter(u => u.room === roomId)
    });

    // Notify others
    socket.to(roomId).emit("user_joined", users.get(socket.id));
  });

  socket.on("load_model", ({ roomId, url }) => {
    const room = rooms.get(roomId);
    if (room) {
      room.currentModelUrl = url;
      io.to(roomId).emit("model_loaded", url);
    }
  });

  socket.on("move", ({ position, rotation }) => {
    const user = users.get(socket.id);
    if (user) {
      user.position = position;
      user.rotation = rotation;
      socket.to(user.room).emit("user_moved", { id: socket.id, position, rotation });
    }
  });

  socket.on("disconnect", () => {
    const user = users.get(socket.id);
    if (user) {
      socket.to(user.room).emit("user_left", socket.id);
      users.delete(socket.id);
    }
    console.log("User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
