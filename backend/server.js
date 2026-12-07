const express = require("express");
const si = require("systeminformation");
const cors = require("cors");
const db = require("./database");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
app.use(cors());

// Create HTTP server and attach Socket.io
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

const logStatsToDB = async () => {
  try {
    const cpu = await si.currentLoad();
    const mem = await si.mem();
    const temp = await si.cpuTemperature();
    const disks = await si.fsSize();
    const disk = disks.find((d) => d.mount === "/") || disks[0];
    const time = await si.time();

    const ramUsedGB = mem.active / 1024 / 1024 / 1024;
    const tempVal = temp.main || 0;

    // --- Get Docker & Processes ---
    let dockerStats = [];
    try {
      const containers = await si.dockerContainers();
      dockerStats = containers.map((c) => ({ name: c.name, state: c.state }));
    } catch (err) {
      dockerStats = [
        { name: "Docker not found or no permissions", state: "N/A" },
      ];
    }

    const processData = await si.processes();
    const topProcesses = processData.list
      .sort((a, b) => b.cpu - a.cpu)
      .slice(0, 5)
      .map((p) => ({ name: p.name, cpu: p.cpu.toFixed(1) + "%" }));

    // 1. Save to Database
    const insert = db.prepare(
      "INSERT INTO stats (cpuUsage, ramUsed, temperature) VALUES (?, ?, ?)",
    );
    insert.run(cpu.currentLoad, ramUsedGB, tempVal);

    // 2. Build the liveStats object

    const liveStats = {
      cpuUsage: cpu.currentLoad.toFixed(2) + "%",
      memory: {
        total: (mem.total / 1024 / 1024 / 1024).toFixed(2) + " GB",
        used: ramUsedGB.toFixed(2) + " GB",
        usePercent: Number(((mem.active / mem.total) * 100).toFixed(1)), // <-- ADD THIS
      },
      disk: disk
        ? {
            size: (disk.size / 1024 / 1024 / 1024).toFixed(2) + " GB",
            used: (disk.used / 1024 / 1024 / 1024).toFixed(2) + " GB",
            usePercent: Number(disk.use.toFixed(1)), // <-- CHANGED THIS to a number
          }
        : "No disk found",

      temperature: temp.main ? temp.main + "°C" : "N/A",
      uptime: (time.uptime / 3600).toFixed(2) + " hours",
      docker: dockerStats,
      processes: topProcesses,
    };

    // 3. Push to frontend via WebSocket!
    io.emit("system-stats", liveStats);
  } catch (error) {
    console.error("Failed to log stats:", error);
  }
};

// Run immediately, then every 2 seconds for live stats
// Run every 2 seconds for live stats

setInterval(logStatsToDB, 2000);

// Keep the history endpoint for the chart
app.get("/api/history", (req, res) => {
  try {
    const history = db
      .prepare("SELECT * FROM stats ORDER BY id DESC LIMIT 20")
      .all()
      .reverse();
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: "Failed to get history" });
  }
});

// Listen using the HTTP server, not just Express
server.listen(3000, () => {
  console.log(`Server running on http://localhost:3000`);
});
