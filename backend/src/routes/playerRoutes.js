const express = require("express");
const router = express.Router();

// let players = [];
const db = require("../../database");


// router.get("/", (req, res) => {
//   res.json(players);
// });

// router.get("/", (req, res) => {
//   db.all("SELECT * FROM players", [], (err, rows) => {
//     if (err) {
//       return res.status(500).json({ error: err.message });
//     }

//     res.json(rows);
//   });
// });

router.get("/", (req, res) => {
  const query = `
    SELECT
      players.id,
      players.name,
      players.role AS role,
      players.team_id AS teamId,
      teams.name AS teamName
    FROM players
    JOIN teams
      ON players.team_id = teams.id
  `;

  db.all(query, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json(rows);
  });
});


router.post("/", (req, res) => {
//   const { name, teamId } = req.body;
  const { name, teamId, role } = req.body;

  db.run(
    "INSERT INTO players (name, team_id, role) VALUES (?, ?, ?)",
    [name, teamId, role],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.status(201).json({
        id: this.lastID,
        name,
        teamId,
        role
      });
    }
  );
});

module.exports = router;
