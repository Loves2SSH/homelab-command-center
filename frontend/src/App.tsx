import { useEffect, useState } from "react";
import "./App.css"; // We will create this next

interface SystemStats {
  cpuUsage: string;
  memory: { total: string; used: string };
  disk: { size: string; used: string; usePercent: string };
  temperature: string;
  uptime: string;
}

function App() {
  const [stats, setStats] = useState<SystemStats | null>(null);

  useEffect(() => {
    // Function to fetch data
    const fetchStats = () => {
      fetch("http://localhost:3000/api/stats")
        .then((response) => response.json())
        .then((data) => setStats(data))
        .catch((error) => console.error("Error fetching stats:", error));
    };

    // Fetch immediately on load
    fetchStats();

    // Then fetch every 2000 milliseconds (2 seconds)
    const interval = setInterval(fetchStats, 2000);

    // Cleanup function so the interval stops if the component unmounts
    return () => clearInterval(interval);
  }, []);

  if (!stats) return <div className="loading">Connecting to Homelab...</div>;

  return (
    <div className="dashboard">
      <h1>Homelab Command Center</h1>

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
  );
}

export default App;
