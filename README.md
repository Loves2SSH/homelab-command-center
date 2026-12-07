# Homelab Command Center

A full stack web dashboard built to monitor Linux server health and hardware metrics in real time.

This project was built to provide a lightweight, self hosted alternative to third party monitoring tools for a Raspberry Pi NAS and custom Linux environments. It queries the host Linux kernel for system data and displays it via a web interface.

## Features

- Live CPU usage and temperature monitoring
- Memory (RAM) usage tracking
- Disk space utilization (specifically parsed for root filesystems)
- System uptime
- SQLite database integration for logging historical metrics
- Real time dual axis line chart (CPU % and RAM GB over time)
- Automatic data refresh every 5 seconds
- Visual progress bars with warning/danger thresholds for Memory and Disk
- Browser push notifications for high CPU (>90%) and high temperature (>85°C)
- WebSocket integration for real-time data streaming

**Frontend:**

- React
- TypeScript
- Vite
- Recharts (Data Visualization)
- Custom CSS

**Backend:**

- Node.js
- Express
- `systeminformation` (Linux kernel metrics)
- SQLite (better-sqlite3)

## How It Works

The application uses a standard client server architecture.

1. The React frontend runs on port 5173 and polls the backend API every 2 seconds.
2. The Node.js/Express backend runs on port 3000.
3. The backend uses the `systeminformation` package to execute system calls and read kernel hardware data.
4. The backend formats this data into JSON, handles CORS policies, and sends it to the frontend.
5. React updates the DOM with the latest metrics.

## Local Development

You will need two terminal windows open to run this project.

### 1. Start the Backend

```bash
cd backend
npm install
node server.js
```

## Remote Access (Tailscale)

To monitor a headless server (like a Raspberry Pi) from a laptop or phone outside the local network, this project uses Tailscale. Tailscale creates a secure, encrypted mesh VPN, eliminating the need for port forwarding or exposing the server directly to the internet.

### 1. Install Tailscale on the Server

SSH into your headless server and run the installation script:

```bash
curl -fsSL https://tailscale.com/install.sh | sh
```
