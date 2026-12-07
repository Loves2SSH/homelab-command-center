const Database = require("better-sqlite3");
const db = new Database("homelab.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    cpuUsage REAL,
    ramUsed REAL,
    temperature REAL
  )
`);

module.exports = db;
