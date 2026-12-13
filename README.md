cat << 'EOF' > README.md

# Homelab Command Center

A full-stack, real-time infrastructure monitoring dashboard deployed on a headless Raspberry Pi 4B.

This project provides a lightweight, self-hosted alternative to enterprise monitoring tools. It queries the host Linux kernel for hardware metrics, monitors Docker containers via socket mounts, and visualizes historical data, all wrapped in a custom dark-fantasy UI.

## Features

- **Real-Time Telemetry:** Live CPU usage, temperature, RAM, and system uptime streamed via WebSockets.
- **Multi-Disk Support:** Automatically detects and displays root SD cards and mounted external NAS storage (e.g., OpenMediaVault drives).
- **Docker Monitoring:** Reads the host Docker daemon to display the status of all running containers.
- **Process Tracking:** Identifies the top 5 CPU-consuming processes on the host system.
- **Historical Data:** Logs system performance to a local SQLite database and visualizes trends using dual-axis Recharts.
- **Threshold Alerts:** Trigger browser notifications if CPU usage exceeds 90% or temperatures exceed 85°C.

## Architecture & Containerization

The application is split into two microservices orchestrated by Docker Compose:

1. **Frontend:** A React/TypeScript app built with Vite, containerized and served via Nginx on port `9090`.
2. **Backend:** A Node.js/Express server running on port `3000` with Socket.io for WebSocket connections.

To monitor the host system from inside the Docker container, the backend mounts specific host directories as read-only volumes (`:ro`):

- `/proc` & `/sys`: To read raw Linux kernel hardware metrics.
- `/var/run/docker.sock`: To read the host's Docker container statuses without requiring privileged access.
- `/srv`: To read external NAS disk usage (specifically tailored for OpenMediaVault).
- `./backend/homelab.db`: A bind mount to persist the SQLite database to the host filesystem.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Recharts
- **Backend:** Node.js, Express, Socket.io, better-sqlite3, systeminformation
- **Infrastructure:** Docker, Docker Compose, Nginx, Raspberry Pi OS (Debian)

## Local Development

You will need two terminal windows open to run this project locally.

### 1. Start the Backend

cd backend
npm install
node server.js

The backend will be running at http://localhost:3000.

### 2. Start the Frontend

Create a .env file in the frontend folder:
VITE_API_URL=http://localhost:3000

Then start the dev server:
cd frontend
npm install
npm run dev

## Production Deployment (Raspberry Pi / Linux Server)

This project is designed to be deployed headlessly using Docker Compose.

1. Clone the repository onto your server:
   git clone https://github.com/Loves2SSH/homelab-command-center.git
   cd homelab-command-center

2. Set the frontend API URL (replace with your server's local IP):
   echo "VITE_API_URL=http://192.168.x.x:3000" > frontend/.env

3. Build and launch the containers in detached mode:
   sudo docker compose up -d --build

4. Access the dashboard from any device on your network at:
   http://<YOUR_SERVER_IP>:9090

## Remote Access (Tailscale)

To monitor the dashboard securely from outside the local network, this project is designed to run alongside Tailscale. Install Tailscale on the server, authenticate it, and access the dashboard via the server's Tailscale IP (100.x.y.z:9090). This eliminates the need for port forwarding.
EOF
