const express = require("express");
const si = require("systeminformation");
const cors = require("cors");
const db = require("./database");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

const logStatsToDB = async () => {
  try {
    const cpu = await si.currentLoad();
    const mem = await si.mem();
    const temp = await si.cpuTemperature();
    const disks = await si.fsSize();
    const time = await si.time();

    const ramUsedGB = mem.active / 1024 / 1024 / 1024;
    const tempVal = temp.main || 0;

    let dockerStats = [];
    try {
      const containers = await si.dockerContainers();
      dockerStats = containers.map((c) => ({ name: c.name, state: c.state }));
    } catch (err) {
      dockerStats = [{ name: "Docker not found", state: "N/A" }];
    }

    const processData = await si.processes();
    const topProcesses = processData.list
      .sort((a, b) => b.cpu - a.cpu)
      .slice(0, 5)
      .map((p) => ({ name: p.name, cpu: p.cpu.toFixed(1) + "%" }));

    const insert = db.prepare(
      "INSERT INTO stats (cpuUsage, ramUsed, temperature) VALUES (?, ?, ?)",
    );
    insert.run(cpu.currentLoad, ramUsedGB, tempVal);

    const targetDisks = disks
      .filter(
        (d) =>
          d.size > 0 &&
          d.fs.startsWith("/dev/") &&
          (d.mount === "/" ||
            d.mount.includes("/srv") ||
            d.mount.includes("/mnt")),
      )
      .map((d) => ({
        name: d.mount,
        size: (d.size / 1024 / 1024 / 1024).toFixed(2) + " GB",
        used: (d.used / 1024 / 1024 / 1024).toFixed(2) + " GB",
        usePercent: Number(d.use.toFixed(1)),
      }));

    const liveStats = {
      cpuUsage: cpu.currentLoad.toFixed(2) + "%",
      memory: {
        total: (mem.total / 1024 / 1024 / 1024).toFixed(2) + " GB",
        used: ramUsedGB.toFixed(2) + " GB",
        usePercent: Number(((mem.active / mem.total) * 100).toFixed(1)),
      },
      disks: targetDisks,
      temperature: temp.main ? temp.main + "°C" : "N/A",
      uptime: (time.uptime / 3600).toFixed(2) + " hours",
      docker: dockerStats,
      processes: topProcesses,
    };

    io.emit("system-stats", liveStats);
  } catch (error) {
    console.error("Failed to log stats:", error);
  }
};

logStatsToDB();
setInterval(logStatsToDB, 2000);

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

server.listen(3000, () =>
  console.log(`Server running on http://localhost:3000`),
);
