const auth = require("../middleware/authMiddleware");
const express = require("express");
const router = express.Router();
const db = require("../../database");


router.get("/", auth, (req, res) => {
  const userId = req.userId;
  console.log("USER ID:", req.userId);

  db.all(
    "SELECT * FROM fantasy_teams WHERE user_id = ?",
    [userId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.json(rows);
    }
  );
});


router.post("/", auth, (req, res) => {
  const { name } = req.body;
  const userId = req.userId;

  /*db.run(
    "INSERT INTO fantasy_teams (name, user_id) VALUES (?, ?)",
    [name, userId],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.status(201).json({
        id: this.lastID,
        name,
        userId
      });
    }
  );*/

  db.run(
  `INSERT INTO fantasy_team_players 
   (fantasy_team_id, player_id, is_captain, is_vice_captain)
   VALUES (?, ?, 0, 0)`,
  [fantasyTeamId, playerId],
  function (err) {
    if (err) {
      if (err.message.includes("UNIQUE constraint failed")) {
        return res.status(400).json({
          error: "Player already exists in fantasy team"
        });
      }

      return res.status(500).json({ error: err.message });
    }

    res.status(201).json({
      fantasyTeamId,
      playerId
    });
  }
);
});


router.post("/:id/players", auth, (req, res) => {
  const fantasyTeamId = req.params.id;
  const { playerId } = req.body;

  // Step 1: Get player info (team + role)
  db.get(
    "SELECT team_id, role FROM players WHERE id = ?",
    [playerId],
    (err, player) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (!player) {
        return res.status(404).json({ error: "Player not found" });
      }

      const { team_id, role } = player;

      // Step 2: MAX 6 per real team check
      const teamCountQuery = `
        SELECT COUNT(*) AS count
        FROM fantasy_team_players ftp
        JOIN players p ON ftp.player_id = p.id
        WHERE ftp.fantasy_team_id = ?
        AND p.team_id = ?
      `;

      db.get(teamCountQuery, [fantasyTeamId, team_id], (err, teamRow) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }

        if (teamRow.count >= 6) {
          return res.status(400).json({
            error: "Maximum 6 players allowed from one real team"
          });
        }

        // Step 3: ROLE COUNT CHECK
        const roleQuery = `
          SELECT p.role, COUNT(*) as count
          FROM fantasy_team_players ftp
          JOIN players p ON ftp.player_id = p.id
          WHERE ftp.fantasy_team_id = ?
          GROUP BY p.role
        `;

        db.all(roleQuery, [fantasyTeamId], (err, rows) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }

          // convert to map
          const roleCount = {
            WK: 0,
            BAT: 0,
            BOWL: 0,
            ALL: 0
          };

          rows.forEach(r => {
            roleCount[r.role] = r.count;
          });

          // Step 4: APPLY ROLE LIMITS
          if (role === "WK" && roleCount.WK >= 4) {
            return res.status(400).json({ error: "Max 4 WK allowed" });
          }

          if (role === "BAT" && roleCount.BAT >= 6) {
            return res.status(400).json({ error: "Max 6 BAT allowed" });
          }

          if (role === "BOWL" && roleCount.BOWL >= 6) {
            return res.status(400).json({ error: "Max 6 BOWL allowed" });
          }

          if (role === "ALL" && roleCount.ALL >= 4) {
            return res.status(400).json({ error: "Max 4 ALL allowed" });
          }

          // Step 5: Insert player
          db.run(
            `INSERT INTO fantasy_team_players (fantasy_team_id, player_id)
             VALUES (?, ?)`,
            [fantasyTeamId, playerId],
            function (err) {
              if (err) {
                if (err.message.includes("UNIQUE constraint failed")) {
                  return res.status(400).json({
                    error: "Player already exists in fantasy team"
                  });
                }

                return res.status(500).json({ error: err.message });
              }

              res.status(201).json({
                fantasyTeamId,
                playerId
              });
            }
          );
        });
      });
    }
  );
});
// GET fantasy team players
router.get("/:id/players", auth, (req, res) => {
  const fantasyTeamId = req.params.id;

//   const query = `
//     SELECT
//       players.id,
//       players.name,
//       teams.name AS teamName
//     FROM fantasy_team_players
//     JOIN players ON fantasy_team_players.player_id = players.id
//     JOIN teams ON players.team_id = teams.id
//     WHERE fantasy_team_players.fantasy_team_id = ?
//   `;
const query = `
  SELECT
    players.id,
    players.name,
    teams.name AS teamName,
    ftp.is_captain,
    ftp.is_vice_captain
  FROM fantasy_team_players ftp
  JOIN players ON ftp.player_id = players.id
  JOIN teams ON players.team_id = teams.id
  WHERE ftp.fantasy_team_id = ?
`;

  db.all(query, [fantasyTeamId], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json(rows);
  });
});

router.get("/:id/points", auth, (req, res) => {
  const fantasyTeamId = req.params.id;

  const query = `
    SELECT
      p.id,
      p.name,
      p.role,
      p.team_id,
      ps.runs,
      ps.wickets,
      ps.catches,
      ftp.is_captain,
      ftp.is_vice_captain
    FROM fantasy_team_players ftp
    JOIN players p ON ftp.player_id = p.id
    LEFT JOIN player_stats ps ON ps.player_id = p.id
    WHERE ftp.fantasy_team_id = ?
  `;

  db.all(query, [fantasyTeamId], (err, players) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    const calculatePoints = require("../utils/calculatePoints");

    let total = 0;

    const result = players.map(player => {
      const stats = {
        runs: player.runs || 0,
        wickets: player.wickets || 0,
        catches: player.catches || 0
      };

      const points = calculatePoints(
        stats,
        player.is_captain === 1,
        player.is_vice_captain === 1
      );

      total += points;

      return {
        playerId: player.id,
        name: player.name,
        points
      };
    });

    res.json({
      totalPoints: total,
      players: result
    });
  });
});

router.get("/leaderboard", auth, (req, res) => {
  const query = `
    SELECT 
      ft.id AS teamId,
      ft.name AS teamName,
      SUM(
        CASE 
          WHEN ftp.is_captain = 1 THEN 
            (ps.runs + ps.wickets * 25 + ps.catches * 8) * 2
          WHEN ftp.is_vice_captain = 1 THEN 
            (ps.runs + ps.wickets * 25 + ps.catches * 8) * 1.5
          ELSE 
            (ps.runs + ps.wickets * 25 + ps.catches * 8)
        END
      ) AS totalPoints
    FROM fantasy_teams ft
    JOIN fantasy_team_players ftp ON ft.id = ftp.fantasy_team_id
    JOIN players p ON ftp.player_id = p.id
    LEFT JOIN player_stats ps ON ps.player_id = p.id
    GROUP BY ft.id
    ORDER BY totalPoints DESC
  `;

  db.all(query, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    const ranked = rows.map((team, index) => ({
      rank: index + 1,
      ...team
    }));

    res.json(ranked);
  });
});

router.post("/:id/set-role", auth, (req, res) => {
  const fantasyTeamId = req.params.id;
  const { playerId, type } = req.body;

  if (!fantasyTeamId) {
    return res.status(400).json({ error: "Team ID missing" });
  }

  // reset old captain/VC
  db.run(
    `UPDATE fantasy_team_players
     SET is_captain = 0, is_vice_captain = 0
     WHERE fantasy_team_id = ?`,
    [fantasyTeamId],
    (err) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      const column = type === "captain" ? "is_captain" : "is_vice_captain";

      db.run(
        `UPDATE fantasy_team_players
         SET ${column} = 1
         WHERE fantasy_team_id = ? AND player_id = ?`,
        [fantasyTeamId, playerId],
        function (err) {
          if (err) {
            return res.status(500).json({ error: err.message });
          }

          res.json({
            message: `${type} set successfully`,
            fantasyTeamId,
            playerId
          });
        }
      );
    }
  );
});

// router.post("/:id/set-role", auth, (req, res) => {
//   const fantasyTeamId = req.params.id;
//   const { playerId, type } = req.body;

//   // Step 1: reset all roles
//   db.run(
//     `UPDATE fantasy_team_players
//      SET is_captain = 0, is_vice_captain = 0
//      WHERE fantasy_team_id = ?`,
//     [fantasyTeamId],
//     (err) => {
//       if (err) {
//         return res.status(500).json({ error: err.message });
//       }

//       // Step 2: set new role
//       const column = type === "captain" ? "is_captain" : "is_vice_captain";

//       db.run(
//         `UPDATE fantasy_team_players
//          SET ${column} = 1
//          WHERE fantasy_team_id = ? AND player_id = ?`,
//         [fantasyTeamId, playerId],
//         function (err) {
//           if (err) {
//             return res.status(500).json({ error: err.message });
//           }

//           res.json({
//             message: `${type} set successfully`,
//             fantasyTeamId,
//             playerId
//           });
//         }
//       );
//     }
//   );
// });

module.exports = router;