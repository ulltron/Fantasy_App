const express = require("express");
const router = express.Router();

const db = require("../../database");


// router.get("/", (req, res) => {
//     res.json(teams);
// });

router.get("/", (req, res) => {
    db.all("SELECT * FROM teams", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.json(rows);
    });
});

// router.post("/", (req, res) => {
//     const { name } = req.body;

//     const team = {
//         id: Date.now(),
//         name
//     };

//     teams.push(team);

//     res.status(201).json(team);
// });

router.post("/", (req, res) => {
    const { name } = req.body;

    db.run(
        "INSERT INTO teams (name) VALUES (?)",
        [name],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.status(201).json({
                id: this.lastID,
                name
            });
        }
    );
});

module.exports = router;