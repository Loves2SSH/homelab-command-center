const express = require("express");
const si = require("systeminformation");
const cors = require("cors");
const db = require("./database");

const app = express();
const PORT = 3000;

app.use(cors());

const logStatsToDB = async () => {
  try {
    const cpu = await si.currentLoad();
    const mem = await si.mem();
    const temp = await si.cpuTemperature();

    const ramUsedGB = mem.active / 1024 / 1024 / 1024;
    const tempVal = temp.main || 0;

    // Insert into SQLite
    const insert = db.prepare(
      "INSERT INTO stats (cpuUsage, ramUsed, temperature) VALUES (?, ?, ?)",
    );
    insert.run(cpu.currentLoad, ramUsedGB, tempVal);

    console.log("Logged stats to database");
  } catch (error) {
    console.error("Failed to log stats:", error);
  }
};

logStatsToDB();
setInterval(logStatsToDB, 60000);

// --- API ENDPOINTS ---

// Live Stats (for the current dashboard)
app.get("/api/stats", async (req, res) => {
  try {
    const cpu = await si.currentLoad();
    const mem = await si.mem();
    const disks = await si.fsSize();
    const disk = disks.find((d) => d.mount === "/") || disks[0];
    const temp = await si.cpuTemperature();
    const time = await si.time();

    const stats = {
      cpuUsage: cpu.currentLoad.toFixed(2) + "%",
      memory: {
        total: (mem.total / 1024 / 1024 / 1024).toFixed(2) + " GB",
        used: (mem.active / 1024 / 1024 / 1024).toFixed(2) + " GB",
      },
      disk: disk
        ? {
            size: (disk.size / 1024 / 1024 / 1024).toFixed(2) + " GB",
            used: (disk.used / 1024 / 1024 / 1024).toFixed(2) + " GB",
            usePercent: disk.use + "%",
          }
        : "No disk found",
      temperature: temp.main ? temp.main + "°C" : "N/A",
      uptime: (time.uptime / 3600).toFixed(2) + " hours",
    };
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: "Failed to get system stats" });
  }
});

// Historical Stats
app.get("/api/history", (req, res) => {
  try {
    // Get the last 20 records, ordered oldest to newest
    const history = db
      .prepare("SELECT * FROM stats ORDER BY id DESC LIMIT 20")
      .all()
      .reverse();
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: "Failed to get history" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
