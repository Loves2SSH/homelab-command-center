import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const socket = io(API_URL);

interface SystemStats {
  cpuUsage: string;
  memory: { total: string; used: string; usePercent: number };
  disks: { name: string; size: string; used: string; usePercent: number }[];
  temperature: string;
  uptime: string;
  docker: { name: string; state: string }[];
  processes: { name: string; cpu: string }[];
}

interface HistoryData {
  id: number;
  timestamp: string;
  cpuUsage: number;
  ramUsed: number;
  temperature: number;
}

function App() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [history, setHistory] = useState<HistoryData[]>([]);

  useEffect(() => {
    if (
      "Notification" in window &&
      Notification.permission !== "granted" &&
      Notification.permission !== "denied"
    ) {
      Notification.requestPermission();
    }

    socket.on("system-stats", (data: SystemStats) => setStats(data));

    const fetchHistory = () => {
      fetch(`${API_URL}/api/history`)
        .then((r) => r.json())
        .then((d) => setHistory(d))
        .catch((e) => console.error(e));
    };
    fetchHistory();
    const historyInterval = setInterval(fetchHistory, 5000);

    return () => {
      socket.off("system-stats");
      clearInterval(historyInterval);
    };
  }, []);

  if (!stats) return <div className="loading">Connecting to Homelab...</div>;

  return (
    <div className="dashboard">
      <h1>Homelab Command Center</h1>

      <div className="card-grid">
        <div className="card">
          <h2>CPU</h2>
          <div className="stat-row">
            <span>Usage:</span> <span>{stats.cpuUsage}</span>
          </div>
          <div className="stat-row">
            <span>Temp:</span> <span>{stats.temperature}</span>
          </div>
        </div>

        <div className="card">
          <h2>Memory</h2>
          <div className="stat-row">
            <span>Used:</span>{" "}
            <span>
              {stats.memory.used} / {stats.memory.total}
            </span>
          </div>
          <div
            style={{
              width: "100%",
              height: "10px",
              backgroundColor: "#222",
              marginTop: "15px",
              borderRadius: "5px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${stats.memory.usePercent}%`,
                backgroundColor:
                  stats.memory.usePercent > 90
                    ? "#ef4444"
                    : stats.memory.usePercent > 75
                      ? "#f0c94a"
                      : "#4ade80",
              }}
            ></div>
          </div>
        </div>

        <div className="card">
          <h2>Uptime</h2>
          <div className="stat-row">
            <span>{stats.uptime}</span>
          </div>
        </div>
      </div>

      <div className="card-grid" style={{ marginTop: "20px" }}>
        {stats.disks.map((disk, i) => (
          <div className="card" key={i}>
            <h2>{disk.name === "/" ? "System (SD)" : "NAS Storage"}</h2>
            <div className="stat-row">
              <span>Used:</span>
              <span>
                {disk.used} / {disk.size}
              </span>
            </div>
            <div
              style={{
                width: "100%",
                height: "10px",
                backgroundColor: "#222",
                marginTop: "15px",
                borderRadius: "5px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${disk.usePercent}%`,
                  backgroundColor:
                    disk.usePercent > 90
                      ? "#ef4444"
                      : disk.usePercent > 75
                        ? "#f0c94a"
                        : "#4ade80",
                }}
              ></div>
            </div>
          </div>
        ))}
      </div>

      <div className="card-grid" style={{ marginTop: "20px" }}>
        <div className="card">
          <h2>Docker Containers</h2>
          <div className="list-container">
            {stats.docker.map((c, i) => (
              <div key={i} className="stat-row">
                <span>{c.name}</span>
                <span
                  style={{
                    color: c.state === "running" ? "#4ade80" : "#f0c94a",
                  }}
                >
                  {c.state}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2>Top Processes (CPU)</h2>
          <div className="list-container">
            {stats.processes.map((p, i) => (
              <div key={i} className="stat-row">
                <span>{p.name}</span>
                <span>{p.cpu}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card chart-card" style={{ marginTop: "20px" }}>
        <h2>CPU & RAM History</h2>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <LineChart
              data={history}
              margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis
                dataKey="timestamp"
                stroke="#d9d2b8"
                tickFormatter={(t) => new Date(String(t)).toLocaleTimeString()}
              />
              <YAxis yAxisId="left" stroke="#f0c94a" domain={[0, 100]} />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="#b6afa9"
                domain={[0, 16]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111",
                  borderColor: "#6b6656",
                  color: "#f0c94a",
                }}
                labelFormatter={(l) => new Date(String(l)).toLocaleTimeString()}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="cpuUsage"
                name="CPU (%)"
                stroke="#f0c94a"
                strokeWidth={2}
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="ramUsed"
                name="RAM (GB)"
                stroke="#b6afa9"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export default App;
