#!/bin/bash
cd "$(dirname "$0")"

echo "Starting VR Viewer Server..."
cd server && npm install && npm run dev &

echo "Starting VR Viewer Client..."
cd client && npm install && npm run dev &

echo "Both services are starting up. Press Ctrl+C to stop both."
wait
