const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const config = require('./config');

// Ensure directory for configured DB_PATH exists before opening SQLite file
fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

const dbOptions = config.dbVerbose ? { verbose: console.log } : {};
const db = new Database(config.dbPath, dbOptions);

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    assignee TEXT,
    status TEXT CHECK( status IN ('TODO', 'IN_PROGRESS', 'DONE') ) NOT NULL DEFAULT 'TODO',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

module.exports = db;
