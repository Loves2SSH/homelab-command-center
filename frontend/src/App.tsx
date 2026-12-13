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
  disk: { size: string; used: string; usePercent: number } | string;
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
    // 1. Request browser notification permission
    if (
      "Notification" in window &&
      Notification.permission !== "granted" &&
      Notification.permission !== "denied"
    ) {
      Notification.requestPermission();
    }

    // 2. WebSocket Listener
    socket.on("connect", () => console.log("Connected to WebSocket!"));

    socket.on("system-stats", (data: SystemStats) => {
      setStats(data);

      // Alert logic inside the WebSocket listener
      const cpuNum = parseFloat(data.cpuUsage);
      const tempNum = parseFloat(data.temperature);

      if (Notification.permission === "granted") {
        if (cpuNum > 90) {
          new Notification("HIGH CPU USAGE", {
            body: `CPU is at ${data.cpuUsage}`,
          });
        }
        if (tempNum > 85) {
          new Notification("HIGH TEMPERATURE", {
            body: `CPU Temp is at ${data.temperature}`,
          });
        }
      }
    });

    // 3. Fetch historical data for the chart
    const fetchHistory = () => {
      fetch(`${API_URL}/api/history`)
        .then((response) => response.json())
        .then((data) => setHistory(data))
        .catch((error) => console.error("Error fetching history:", error));
    };

    fetchHistory();
    const historyInterval = setInterval(fetchHistory, 5000);

    // 4. Cleanup
    return () => {
      socket.off("connect");
      socket.off("system-stats");
      clearInterval(historyInterval);
    };
  }, []);

  if (!stats) return <div className="loading">Connecting to Homelab...</div>;

  return (
    <div className="dashboard">
      <h1>Homelab Command Center</h1>

      {/* Top Row: Core Stats */}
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
            <span>Used:</span>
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
          <h2>Disk</h2>
          {typeof stats.disk === "string" ? (
            <div className="stat-row">{stats.disk}</div>
          ) : (
            <>
              <div className="stat-row">
                <span>Used:</span>
                <span>
                  {stats.disk.used} / {stats.disk.size}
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
                    width: `${stats.disk.usePercent}%`,
                    backgroundColor:
                      stats.disk.usePercent > 90
                        ? "#ef4444"
                        : stats.disk.usePercent > 75
                          ? "#f0c94a"
                          : "#4ade80",
                  }}
                ></div>
              </div>
            </>
          )}
        </div>

        <div className="card">
          <h2>Uptime</h2>
          <div className="stat-row">
            <span>{stats.uptime}</span>
          </div>
        </div>
      </div>

      {/* Middle Row: Docker & Processes */}
      <div className="card-grid" style={{ marginTop: "20px" }}>
        <div className="card">
          <h2>Docker Containers</h2>
          <div className="list-container">
            {stats.docker.map((container, index) => (
              <div key={index} className="stat-row">
                <span>{container.name}</span>
                <span
                  style={{
                    color:
                      container.state === "running" ? "#4ade80" : "#f0c94a",
                  }}
                >
                  {container.state}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2>Top Processes (CPU)</h2>
          <div className="list-container">
            {stats.processes.map((proc, index) => (
              <div key={index} className="stat-row">
                <span>{proc.name}</span>
                <span>{proc.cpu}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: The Chart */}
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
                tickFormatter={(tick) =>
                  new Date(tick).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })
                }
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
                labelFormatter={(label) => new Date(label).toLocaleTimeString()}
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
