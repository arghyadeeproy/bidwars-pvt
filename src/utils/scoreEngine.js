// ─── Score Engine ─────────────────────────────────────────────────────────────
// Final Score = IPL Performance Points + Record Holder Bonus + Purse Bonus - Penalties
// Captain: 2× iplPerformancePoints | Vice-Captain: 1.5× iplPerformancePoints
// Purse Bonus: +1 point per 1 Crore remaining

/**
 * Compute final scores for all teams.
 * @param {object} teams      - { teamId: teamDoc } from Firestore
 * @param {object} allPlayers - { playerId: playerDoc } master player map
 * @param {object} penalties  - { teamId: totalPenaltyPoints }
 * @returns {Array} sorted array of team score entries (highest first)
 */
export function computeAllScores(teams, allPlayers, penalties = {}) {
  return Object.values(teams)
    .map((team) => computeTeamScore(team, allPlayers, penalties[team.id] || 0))
    .sort((a, b) => b.totalScore - a.totalScore);
}

export function computeTeamScore(team, allPlayers, penaltyPoints = 0) {
  let iplPoints = 0;
  let captainBonus = 0;
  let vcBonus = 0;
  let recordBonus = 0;
  const playerBreakdown = [];

  (team.players || []).forEach(({ playerId, soldPrice }) => {
    const player = allPlayers[playerId];
    if (!player) return;

    let pts = player.iplPerformancePoints || 0;
    let multiplier = 1;

    if (playerId === team.captain) {
      multiplier = 2;
      captainBonus += pts; // extra pts from 2x
    } else if (playerId === team.viceCaptain) {
      multiplier = 1.5;
      vcBonus += pts * 0.5; // extra pts from 1.5x
    }

    const effective = pts * multiplier;
    iplPoints += effective;

    const recBonus = player.recordHolderBonusPoints || 0;
    recordBonus += recBonus;

    playerBreakdown.push({
      player,
      soldPrice,
      basePoints: pts,
      multiplier,
      effectivePoints: effective,
      recordBonus: recBonus,
      isCaptain: playerId === team.captain,
      isVC: playerId === team.viceCaptain,
    });
  });

  // Purse bonus: +1 point per 1 Crore remaining (floor)
  const purseBonus = Math.floor(team.purseLeft || 0);

  const rawScore = Math.round(iplPoints + recordBonus + purseBonus);
  const totalScore = Math.max(0, rawScore - penaltyPoints);

  return {
    team,
    iplPoints: Math.round(iplPoints),
    captainBonus: Math.round(captainBonus),
    vcBonus: Math.round(vcBonus),
    recordBonus,
    purseBonus,
    penaltyPoints,
    rawScore,
    totalScore,
    playerBreakdown,
  };
}
