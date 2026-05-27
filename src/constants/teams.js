// ─── Default Auction Config ───────────────────────────────────────────────────
// Used as fallback when Firestore room config isn't loaded yet.
export const AUCTION_CONFIG = {
  TOTAL_PURSE: 70,       // Crores (default)
  MIN_PLAYERS: 11,       // full squad required
  MAX_PLAYERS: 11,
  DEFAULT_TIMER: 30,     // seconds per bid
};

// Sample teams (used only for local fallback; real teams come from Firestore)
export const TEAMS = [
  { id:"t1", name:"Team Alpha",   shortName:"ALPHA", primaryColor:"#004BA0", accentColor:"#D4AF37" },
  { id:"t2", name:"Team Bravo",   shortName:"BRAVO", primaryColor:"#C8A800", accentColor:"#0081C8" },
  { id:"t3", name:"Team Crimson", shortName:"CMSN",  primaryColor:"#EC1C24", accentColor:"#222222" },
  { id:"t4", name:"Team Delta",   shortName:"DELTA", primaryColor:"#3A225D", accentColor:"#B3A123" },
  { id:"t5", name:"Team Echo",    shortName:"ECHO",  primaryColor:"#254AA5", accentColor:"#C0407A" },
  { id:"t6", name:"Team Falcon",  shortName:"FLCN",  primaryColor:"#17479E", accentColor:"#EF1C25" },
];

// Used to build local initial state if room hasn't loaded yet
export const getInitialTeamState = () =>
  TEAMS.reduce((acc, team) => {
    acc[team.id] = {
      ...team,
      players: [],
      purseLeft: AUCTION_CONFIG.TOTAL_PURSE,
      captain: null,
      viceCaptain: null,
      penalties: [],
    };
    return acc;
  }, {});
