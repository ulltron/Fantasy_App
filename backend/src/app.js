// require("../database");
// const fantasyTeamRoutes = require("./routes/fantasyTeams");

// const teamRoutes = require("./routes/teamRoutes");
// const playerRoutes = require("./routes/playerRoutes");
// const express = require("express");
// const cors = require("cors");

// const app = express();
// const matchRoutes = require("./routes/matches");
// const authRoutes = require("./routes/auth");
// // const matchRoutes = require("./routes/matches");

// // app.use("/matches", matchRoutes);
// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));


// app.use("/auth", authRoutes);
// app.use("/matches", matchRoutes);
// console.log("MATCH ROUTES LOADED");
// app.use(cors());
// app.use(express.json());
// app.use("/teams", teamRoutes);
// app.use("/players", playerRoutes);
// app.use("/fantasy-teams", fantasyTeamRoutes);

// app.get("/", (req, res) => {
//     res.send("Fantasy Cricket API Running");
// });

// const PORT = 3000;

// app.listen(PORT, () => {
//     console.log(`Server running on ${PORT}`);
// });

require("../database");

const express = require("express");
const cors = require("cors");

const teamRoutes = require("./routes/teamRoutes");
const playerRoutes = require("./routes/playerRoutes");
const fantasyTeamRoutes = require("./routes/fantasyTeams");
const matchRoutes = require("./routes/matches");
const authRoutes = require("./routes/auth");

const app = express();

/* MIDDLEWARE FIRST */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ROUTES */
app.use("/auth", authRoutes);
app.use("/teams", teamRoutes);
app.use("/players", playerRoutes);
app.use("/fantasy-teams", fantasyTeamRoutes);
app.use("/matches", matchRoutes);

app.get("/", (req, res) => {
    res.send("Fantasy Cricket API Running");
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
});