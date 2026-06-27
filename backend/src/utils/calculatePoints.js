function calculatePoints(stats, isCaptain, isViceCaptain) {
  let points = 0;

  // Batting
  points += stats.runs * 1;

  if (stats.runs >= 50) points += 10;
  if (stats.runs >= 100) points += 25;

  // Bowling
  points += stats.wickets * 25;

  // Fielding
  points += stats.catches * 8;

  // Multipliers
  if (isCaptain) {
    points *= 2;
  } else if (isViceCaptain) {
    points *= 1.5;
  }

  return points;
}

module.exports = calculatePoints;