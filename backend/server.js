const express = require("express");
const si = require("systeminformation");
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(cors());

app.get("/api/stats", async (req, res) => {
  try {
    //=======CPU AND MEMORY=======//
    const cpu = await si.currentLoad();
    const mem = await si.mem();

    //====== DISK ===========//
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

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
