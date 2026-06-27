const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./fantasy.db", (err) => {
  if (err) {
    console.error(err.message);
  } else {
    console.log("Connected to SQLite database.");
  }
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    )
  `);

  db.run(
    `INSERT OR IGNORE INTO teams (id, name)
     VALUES (1, 'Royal')`
  );
  db.run(`
  CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    team_id INTEGER
  ) 
`);
db.run(`
  ALTER TABLE players
  ADD COLUMN role TEXT
`, (err) => {
  if (err && !err.message.includes("duplicate column name")) {
    console.error(err.message);
  }
});
db.run(`
  CREATE TABLE IF NOT EXISTS fantasy_teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  )
`);
db.run(`
  CREATE TABLE IF NOT EXISTS fantasy_team_players (
    fantasy_team_id INTEGER,
    player_id INTEGER,
    PRIMARY KEY (fantasy_team_id, player_id),
    FOREIGN KEY (fantasy_team_id) REFERENCES fantasy_teams(id),
    FOREIGN KEY (player_id) REFERENCES players(id)
  )
`);
});

module.exports = db;