import { useEffect, useState } from "react";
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

interface SystemStats {
  cpuUsage: string;
  memory: { total: string; used: string };
  disk: { size: string; used: string; usePercent: string };
  temperature: string;
  uptime: string;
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
    const fetchData = () => {
      // Fetch live stats
      fetch("http://localhost:3000/api/stats")
        .then((response) => response.json())
        .then((data) => setStats(data))
        .catch((error) => console.error("Error fetching stats:", error));

      // Fetch history
      fetch("http://localhost:3000/api/history")
        .then((response) => response.json())
        .then((data) => setHistory(data))
        .catch((error) => console.error("Error fetching history:", error));
    };

    fetchData(); // Fetch immediately
    const interval = setInterval(fetchData, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, []);

  if (!stats) return <div className="loading">Connecting to Homelab...</div>;

  return (
    <div className="dashboard">
      <h1>Homelab Command Center</h1>

      {/* Live Stats Cards */}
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
        </div>

        <div className="card">
          <h2>Disk</h2>
          <div className="stat-row">
            <span>Used:</span>{" "}
            <span>
              {stats.disk.used} / {stats.disk.size} ({stats.disk.usePercent})
            </span>
          </div>
        </div>

        <div className="card">
          <h2>Uptime</h2>
          <div className="stat-row">
            <span>{stats.uptime}</span>
          </div>
        </div>
      </div>

      {/* The Chart */}
      <div className="card chart-card">
        <h2>CPU & RAM History</h2>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <LineChart
              data={history}
              margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />

              {/* X-Axis: Show Time instead of ID */}
              <XAxis
                dataKey="timestamp"
                stroke="#d9d2b8"
                tickFormatter={(tick) =>
                  new Date(tick).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                }
              />

              {/* Y-Axis Left: For CPU (%) */}
              <YAxis yAxisId="left" stroke="#f0c94a" domain={[0, 100]} />

              {/* Y-Axis Right: For RAM (GB) */}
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

              {/* Attach lines to their respective axes */}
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
