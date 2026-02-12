console.log("db.js file loaded");

const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("users.db", (err) => {
  if (err) {
    console.error("Database error:", err.message);
  } else {
    console.log("Connected to SQLite database");
  }
});

db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT,
    invited_by INTEGER
  )
`);

module.exports = db;
