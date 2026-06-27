const express = require("express");
const router = express.Router();
const db = require("../../database");
const calculatePoints = require("../utils/calculatePoints");

// Simulate match
// router.post("/simulate/:teamA/:teamB", (req, res) => {
//   const { teamA, teamB } = req.params;

//   // Get all players from both teams
//   const query = `
//     SELECT id FROM players
//     WHERE team_id IN (?, ?)
//   `;

//   db.all(query, [teamA, teamB], (err, players) => {
//     if (err) {
//       return res.status(500).json({ error: err.message });
//     }

//     players.forEach(player => {
//       const runs = Math.floor(Math.random() * 100);
//       const wickets = Math.floor(Math.random() * 4);
//       const catches = Math.floor(Math.random() * 3);

//       db.run(
//         `INSERT INTO player_stats (player_id, runs, wickets, catches)
//          VALUES (?, ?, ?, ?)`,
//         [player.id, runs, wickets, catches]
//       );
//     });

//     res.json({
//       message: "Match simulated successfully",
//       playersUpdated: players.length
//     });
//   });
// });

router.post("/simulate/:teamA/:teamB", (req, res) => {
  const { teamA, teamB } = req.params;

  db.run(
    "INSERT INTO matches (team_a, team_b) VALUES (?, ?)",
    [teamA, teamB],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      const matchId = this.lastID;

      const query = `
        SELECT id FROM fantasy_teams
        WHERE user_id IN (?, ?)
      `;

      db.all(query, [teamA, teamB], (err, teams) => {
        if (err) return res.status(500).json({ error: err.message });

        // teams.forEach(team => {
        // //   const points = Math.floor(Math.random() * 300);
        //     const points = calculatePoints(stats, isCaptain, isViceCaptain);

        //   db.run(
        //     `INSERT INTO match_results (match_id, fantasy_team_id, total_points)
        //      VALUES (?, ?, ?)`,
        //     [matchId, team.id, points]
        //   );
        // });

        teams.forEach(team => {
            let totalPoints = 0;

            db.all(
                `SELECT player_id, is_captain, is_vice_captain 
                 FROM fantasy_team_players 
                 WHERE fantasy_team_id = ?`,
                [team.id],
                (err, players) => {
                if (err) return console.log(err);

                players.forEach(p => {

        // ✅ DEFINE stats FIRST (THIS FIXES YOUR ERROR)
        const stats = {
          runs: Math.floor(Math.random() * 100),
          wickets: Math.floor(Math.random() * 5),
          catches: Math.floor(Math.random() * 3)
        };

        const isCaptain = p.is_captain === 1;
        const isViceCaptain = p.is_vice_captain === 1;

        const points = calculatePoints(stats, isCaptain, isViceCaptain);

        totalPoints += points;
      });

      db.run(
        `INSERT INTO match_results (match_id, fantasy_team_id, total_points)
         VALUES (?, ?, ?)`,
        [matchId, team.id, totalPoints]
      );
    }
  );
});

        res.json({
          message: "Match simulated & saved",
          matchId,
          teamsProcessed: teams.length
        });
      });
    }
  );
});

router.get("/leaderboard/:matchId", (req, res) => {
  const { matchId } = req.params;

  const query = `
    SELECT 
      ft.name AS teamName,
      mr.total_points
    FROM match_results mr
    JOIN fantasy_teams ft ON mr.fantasy_team_id = ft.id
    WHERE mr.match_id = ?
    ORDER BY mr.total_points DESC
  `;

  db.all(query, [matchId], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });

    const ranked = rows.map((team, index) => ({
      rank: index + 1,
      ...team
    }));

    res.json(ranked);
  });
});

router.get("/", (req, res) => {
  db.all(
    "SELECT * FROM matches ORDER BY created_at DESC",
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

module.exports = router;





//////////////



// const express = require("express");
// const router = express.Router();

// router.get("/", (req, res) => {
//   res.json({ message: "MATCH ROUTES WORKING" });
// });

// module.exports = router;