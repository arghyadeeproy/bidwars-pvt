// ─── Squad Validator ──────────────────────────────────────────────────────────
// Enforces IPL-style squad rules per the spec

export const SQUAD_RULES = {
  MAX_PLAYERS: 11,
  MAX_OVERSEAS: 4,
  MIN_WK: 1,
  MIN_BOWLING: 5,  // All Rounder + any Bowler type
  MIN_BATTING: 6,  // All Rounder + Batter + Wicket Keeper
};

// Player types that count as bowling options
export const BOWLING_TYPES = [
  "All Rounder",
  "Specialist Bowler",
  "Spin Bowler",
  "Fast Bowler",
  "Medium Pacer",
];

// Player types that count as batting options
export const BATTING_TYPES = [
  "All Rounder",
  "Batter",
  "Wicket Keeper",
];

// Player types available in the system
export const PLAYER_TYPES = [
  "Batter",
  "Wicket Keeper",
  "Specialist Bowler",
  "Spin Bowler",
  "Fast Bowler",
  "Medium Pacer",
  "All Rounder",
];

/**
 * Validates whether a player CAN be added to a team mid-auction.
 * @param {object} team - current team state { players, purseLeft }
 * @param {object} player - player being bid { type, isOverseas, basePrice }
 * @param {number} bidAmount - current bid amount in Crores
 * @param {object} allPlayers - map of playerId → player object
 * @returns {{ valid: boolean, violations: string[] }}
 */
export function validatePurchase(team, player, bidAmount, allPlayers) {
  const violations = [];
  const squad = team.players.map((p) => allPlayers[p.playerId]).filter(Boolean);

  // 1. Squad size
  if (squad.length >= SQUAD_RULES.MAX_PLAYERS) {
    violations.push(`Squad full — maximum ${SQUAD_RULES.MAX_PLAYERS} players allowed.`);
  }

  // 2. Purse check
  if (bidAmount > team.purseLeft) {
    violations.push(`Insufficient purse. Need ₹${bidAmount} Cr, have ₹${team.purseLeft.toFixed(2)} Cr.`);
  }

  // 3. Overseas cap
  if (player.isOverseas) {
    const currentOverseas = squad.filter((p) => p.isOverseas).length;
    if (currentOverseas >= SQUAD_RULES.MAX_OVERSEAS) {
      violations.push(`Overseas cap reached — maximum ${SQUAD_RULES.MAX_OVERSEAS} overseas players allowed.`);
    }
  }

  return { valid: violations.length === 0, violations };
}

/**
 * Checks a completed squad for missing requirements (used for penalty calc).
 * @param {object} team - team with players array
 * @param {object} allPlayers - map of playerId → player object
 * @returns {{ valid: boolean, violations: string[], missing: object }}
 */
export function validateFinalSquad(team, allPlayers) {
  const violations = [];
  const squad = team.players.map((p) => allPlayers[p.playerId]).filter(Boolean);

  const wkCount = squad.filter((p) => p.type === "Wicket Keeper").length;
  const bowlingCount = squad.filter((p) => BOWLING_TYPES.includes(p.type)).length;
  const battingCount = squad.filter((p) => BATTING_TYPES.includes(p.type)).length;
  const overseasCount = squad.filter((p) => p.isOverseas).length;

  const missing = {};

  if (wkCount < SQUAD_RULES.MIN_WK) {
    const short = SQUAD_RULES.MIN_WK - wkCount;
    violations.push(`Missing ${short} Wicket Keeper(s).`);
    missing.wicketKeeper = short;
  }
  if (bowlingCount < SQUAD_RULES.MIN_BOWLING) {
    const short = SQUAD_RULES.MIN_BOWLING - bowlingCount;
    violations.push(`Missing ${short} bowling option(s) (need min ${SQUAD_RULES.MIN_BOWLING}).`);
    missing.bowling = short;
  }
  if (battingCount < SQUAD_RULES.MIN_BATTING) {
    const short = SQUAD_RULES.MIN_BATTING - battingCount;
    violations.push(`Missing ${short} batting option(s) (need min ${SQUAD_RULES.MIN_BATTING}).`);
    missing.batting = short;
  }
  if (overseasCount > SQUAD_RULES.MAX_OVERSEAS) {
    violations.push(`Too many overseas players: ${overseasCount}/${SQUAD_RULES.MAX_OVERSEAS}.`);
    missing.overseas = overseasCount - SQUAD_RULES.MAX_OVERSEAS;
  }

  return { valid: violations.length === 0, violations, missing };
}

/**
 * Returns a live squad status summary for a team dashboard.
 */
export function getSquadStatus(team, allPlayers) {
  const squad = team.players.map((p) => allPlayers[p.playerId]).filter(Boolean);
  return {
    total: squad.length,
    overseas: squad.filter((p) => p.isOverseas).length,
    wicketKeepers: squad.filter((p) => p.type === "Wicket Keeper").length,
    bowlingOptions: squad.filter((p) => BOWLING_TYPES.includes(p.type)).length,
    battingOptions: squad.filter((p) => BATTING_TYPES.includes(p.type)).length,
    hasMinWK: squad.filter((p) => p.type === "Wicket Keeper").length >= SQUAD_RULES.MIN_WK,
    hasMinBowling: squad.filter((p) => BOWLING_TYPES.includes(p.type)).length >= SQUAD_RULES.MIN_BOWLING,
    hasMinBatting: squad.filter((p) => BATTING_TYPES.includes(p.type)).length >= SQUAD_RULES.MIN_BATTING,
    hasMaxOverseas: squad.filter((p) => p.isOverseas).length >= SQUAD_RULES.MAX_OVERSEAS,
    isFull: squad.length >= SQUAD_RULES.MAX_PLAYERS,
  };
}
