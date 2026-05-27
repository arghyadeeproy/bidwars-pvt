// ─── Penalty Engine ───────────────────────────────────────────────────────────

export const DEFAULT_PENALTIES = {
  excessOverseas: 10,       // per extra overseas player
  excessPlayers: 10,        // buying beyond squad limit
  missingWicketKeeper: 50,  // per missing WK at end
  missingBowlingOptions: 50,// if bowling count < 5 at end
  missingBattingOptions: 50,// if batting count < 6 at end
};

/**
 * Compute penalties for a team at end of auction.
 * @param {object} team
 * @param {object} allPlayers
 * @param {object} squadViolations - from validateFinalSquad()
 * @param {object} penaltyConfig   - from room config (editable by admin)
 * @returns {{ total: number, breakdown: Array }}
 */
export function computePenalties(team, squadViolations, penaltyConfig = {}) {
  const cfg = { ...DEFAULT_PENALTIES, ...penaltyConfig };
  const breakdown = [];
  let total = 0;

  const { missing = {} } = squadViolations;

  if (missing.wicketKeeper) {
    const pts = cfg.missingWicketKeeper * missing.wicketKeeper;
    breakdown.push({ reason: "Missing Wicket Keeper", points: pts });
    total += pts;
  }
  if (missing.bowling) {
    const pts = cfg.missingBowlingOptions;
    breakdown.push({ reason: "Insufficient bowling options", points: pts });
    total += pts;
  }
  if (missing.batting) {
    const pts = cfg.missingBattingOptions;
    breakdown.push({ reason: "Insufficient batting options", points: pts });
    total += pts;
  }
  if (missing.overseas) {
    const pts = cfg.excessOverseas * missing.overseas;
    breakdown.push({ reason: "Excess overseas players", points: pts });
    total += pts;
  }

  // Add manual penalties logged per team (from bid violations in penalty mode)
  const manualPenalties = team.penalties || [];
  manualPenalties.forEach((p) => {
    breakdown.push({ reason: p.reason, points: p.points });
    total += p.points;
  });

  return { total, breakdown };
}

/**
 * Get a penalty log entry for a bid-time violation (used in penalty mode).
 */
export function buildBidViolationPenalty(violationType, cfg = {}) {
  const config = { ...DEFAULT_PENALTIES, ...cfg };
  const penaltyMap = {
    excessOverseas: { reason: "5th overseas player purchased", points: config.excessOverseas },
    excessPlayers: { reason: "Player bought beyond squad limit", points: config.excessPlayers },
  };
  return penaltyMap[violationType] || { reason: "Rule violation", points: 10 };
}
