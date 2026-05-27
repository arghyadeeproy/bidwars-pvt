import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import {
  subscribeAuctionState, updateAuctionState,
  subscribeTeams, updateTeam,
  subscribeBidHistory, logBidEvent,
  subscribeRoomConfig, subscribeMasterPlayers,
} from "../firebase/firestore";
import { getNextBid, getPrevBid } from "../utils/bidEngine";
import { validatePurchase } from "../utils/squadValidator";

// ── Fixed room ID for this deployment ────────────────────────────────────────
export const ROOM_ID = import.meta.env.VITE_ROOM_ID || "room1";

// ── Action Types ──────────────────────────────────────────────────────────────
export const ACTIONS = {
  // Auction flow
  START_AUCTION:        "START_AUCTION",
  PAUSE_AUCTION:        "PAUSE_AUCTION",
  RESUME_AUCTION:       "RESUME_AUCTION",
  END_AUCTION:          "END_AUCTION",
  // Bidding
  BID_UP:               "BID_UP",
  BID_DOWN:             "BID_DOWN",
  SET_BID:              "SET_BID",
  SET_BIDDING_TEAM:     "SET_BIDDING_TEAM",
  // Player outcomes
  SOLD_TO_TEAM:         "SOLD_TO_TEAM",
  MARK_UNSOLD:          "MARK_UNSOLD",
  SKIP_PLAYER:          "SKIP_PLAYER",
  REOPEN_UNSOLD:        "REOPEN_UNSOLD",
  // Unsold phase
  START_UNSOLD_PHASE:   "START_UNSOLD_PHASE",
  SELL_UNSOLD_TO_TEAM:  "SELL_UNSOLD_TO_TEAM",
  SKIP_UNSOLD:          "SKIP_UNSOLD",
  SET_UNSOLD_BID:       "SET_UNSOLD_BID",
  // Leadership
  SET_CAPTAIN:          "SET_CAPTAIN",
  SET_VICE_CAPTAIN:     "SET_VICE_CAPTAIN",
  // Player release
  RELEASE_PLAYER:       "RELEASE_PLAYER",
  // Timer
  START_TIMER:          "START_TIMER",
  STOP_TIMER:           "STOP_TIMER",
  RESET_TIMER:          "RESET_TIMER",
};

const AuctionContext = createContext(null);

// ── Initial local state shape ─────────────────────────────────────────────────
const LOCAL_INIT = {
  phase: "pre",
  currentPlayerIndex: 0,
  currentBid: 0,
  currentBiddingTeamId: null,
  isStarted: false,
  isPaused: false,
  isFinished: false,
  unsoldPhaseActive: false,
  unsoldCurrentIndex: 0,
  unsoldCurrentBid: 0,
  playerQueue: [],
  unsoldPool: [],
  soldPlayers: {},
  timerSeconds: 30,
  isTimerRunning: false,
  teams: {},
  bidHistory: [],
  roomConfig: null,
  players: {},
  validationError: null,
};

export function AuctionProvider({ children }) {
  const [state, setState] = useState(LOCAL_INIT);
  const timerRef          = useRef(null);

  // ── Subscribe to Firestore on mount (fixed ROOM_ID) ───────────────────────
  useEffect(() => {
    const unsubState  = subscribeAuctionState(ROOM_ID, (data) =>
      setState((prev) => ({ ...prev, ...data }))
    );
    const unsubTeams  = subscribeTeams(ROOM_ID, (teams) =>
      setState((prev) => ({ ...prev, teams }))
    );
    const unsubBids   = subscribeBidHistory(ROOM_ID, (bidHistory) =>
      setState((prev) => ({ ...prev, bidHistory }))
    );
    const unsubConfig = subscribeRoomConfig(ROOM_ID, (roomConfig) =>
      setState((prev) => ({ ...prev, roomConfig }))
    );
    const unsubPlayers = subscribeMasterPlayers((players) =>
      setState((prev) => ({ ...prev, players }))
    );

    return () => { unsubState(); unsubTeams(); unsubBids(); unsubConfig(); unsubPlayers(); };
  }, []); // runs once — ROOM_ID is a constant

  // ── Client-side countdown timer ───────────────────────────────────────────
  useEffect(() => {
    if (state.isTimerRunning && state.timerSeconds > 0) {
      timerRef.current = setTimeout(() => {
        setState((prev) => ({ ...prev, timerSeconds: prev.timerSeconds - 1 }));
      }, 1000);
    } else if (state.isTimerRunning && state.timerSeconds === 0) {
      clearTimeout(timerRef.current);
      setState((prev) => ({ ...prev, isTimerRunning: false }));
    }
    return () => clearTimeout(timerRef.current);
  }, [state.isTimerRunning, state.timerSeconds]);

  // ── Dispatch → Firestore writes ───────────────────────────────────────────
  const dispatch = useCallback(async (action) => {
    const roomId = ROOM_ID;

    switch (action.type) {

      case ACTIONS.START_AUCTION: {
        const { playerQueue } = action.payload;
        const firstPlayer = state.players[playerQueue[0]];
        await updateAuctionState(roomId, {
          isStarted: true,
          isPaused: false,
          phase: "main",
          playerQueue,
          currentPlayerIndex: 0,
          currentBid: firstPlayer?.basePrice || 0.5,
          currentBiddingTeamId: null,
        });
        break;
      }

      case ACTIONS.PAUSE_AUCTION:
        await updateAuctionState(roomId, { isPaused: true });
        break;

      case ACTIONS.RESUME_AUCTION:
        await updateAuctionState(roomId, { isPaused: false });
        break;

      case ACTIONS.END_AUCTION:
        await updateAuctionState(roomId, { isFinished: true, phase: "complete", isTimerRunning: false });
        break;

      case ACTIONS.BID_UP: {
        const next = getNextBid(state.currentBid);
        await updateAuctionState(roomId, { currentBid: next });
        break;
      }

      case ACTIONS.BID_DOWN: {
        const curPlayer = state.players[state.playerQueue[state.currentPlayerIndex]];
        const prev = getPrevBid(state.currentBid, curPlayer?.basePrice || 0.05);
        await updateAuctionState(roomId, { currentBid: prev });
        break;
      }

      case ACTIONS.SET_BID:
        await updateAuctionState(roomId, { currentBid: action.payload });
        break;

      case ACTIONS.SET_BIDDING_TEAM:
        await updateAuctionState(roomId, { currentBiddingTeamId: action.payload });
        break;

      case ACTIONS.SOLD_TO_TEAM: {
        const { teamId } = action.payload;
        const playerId = state.playerQueue[state.currentPlayerIndex];
        const player   = state.players[playerId];
        const team     = state.teams[teamId];
        if (!player || !team) break;

        const { valid, violations } = validatePurchase(team, player, state.currentBid, state.players);
        const roomCfg   = state.roomConfig || {};
        const penaltyMode = roomCfg.penaltyMode === "penalty";

        if (!valid && !penaltyMode) {
          setState((prev) => ({ ...prev, validationError: violations }));
          break;
        }

        const updatedPlayers = [...(team.players || []), { playerId, soldPrice: state.currentBid }];
        const updatedPurse   = parseFloat((team.purseLeft - state.currentBid).toFixed(2));
        let penalties = [...(team.penalties || [])];
        if (!valid && penaltyMode) {
          violations.forEach((v) => penalties.push({ reason: v, points: 10 }));
        }
        await updateTeam(roomId, teamId, { players: updatedPlayers, purseLeft: updatedPurse, penalties });

        await logBidEvent(roomId, {
          type: "sold",
          playerId,
          playerName: player.name,
          teamId,
          teamName: team.name,
          amount: state.currentBid,
        });

        const nextIdx    = state.currentPlayerIndex + 1;
        const isFinished = nextIdx >= state.playerQueue.length;
        const nextPlayer = isFinished ? null : state.players[state.playerQueue[nextIdx]];
        await updateAuctionState(roomId, {
          soldPlayers: { ...state.soldPlayers, [playerId]: { teamId, soldPrice: state.currentBid } },
          currentPlayerIndex: nextIdx,
          currentBid: nextPlayer?.basePrice || 0,
          currentBiddingTeamId: null,
          phase: isFinished ? "unsold_check" : "main",
          isTimerRunning: false,
        });
        break;
      }

      case ACTIONS.MARK_UNSOLD: {
        const playerId = state.playerQueue[state.currentPlayerIndex];
        const player   = state.players[playerId];
        await logBidEvent(roomId, { type: "unsold", playerId, playerName: player?.name, teamId: null, teamName: null, amount: 0 });
        const nextIdx    = state.currentPlayerIndex + 1;
        const isFinished = nextIdx >= state.playerQueue.length;
        const nextPlayer = isFinished ? null : state.players[state.playerQueue[nextIdx]];
        await updateAuctionState(roomId, {
          unsoldPool: [...state.unsoldPool, playerId],
          currentPlayerIndex: nextIdx,
          currentBid: nextPlayer?.basePrice || 0,
          currentBiddingTeamId: null,
          phase: isFinished ? "unsold_check" : "main",
          isTimerRunning: false,
        });
        break;
      }

      case ACTIONS.SKIP_PLAYER: {
        const playerId   = state.playerQueue[state.currentPlayerIndex];
        const player     = state.players[playerId];
        const nextIdx    = state.currentPlayerIndex + 1;
        const isFinished = nextIdx >= state.playerQueue.length;
        const nextPlayer = isFinished ? null : state.players[state.playerQueue[nextIdx]];
        await logBidEvent(roomId, { type: "skip", playerId, playerName: player?.name, teamId: null, teamName: null, amount: 0 });
        await updateAuctionState(roomId, {
          unsoldPool: [...state.unsoldPool, playerId],
          currentPlayerIndex: nextIdx,
          currentBid: nextPlayer?.basePrice || 0,
          currentBiddingTeamId: null,
          isTimerRunning: false,
        });
        break;
      }

      case ACTIONS.START_UNSOLD_PHASE: {
        const firstId = state.unsoldPool[0];
        const first   = state.players[firstId];
        await updateAuctionState(roomId, {
          phase: "unsold",
          unsoldPhaseActive: true,
          unsoldCurrentIndex: 0,
          unsoldCurrentBid: first?.basePrice || 0.5,
        });
        break;
      }

      case ACTIONS.SELL_UNSOLD_TO_TEAM: {
        const { teamId } = action.payload;
        const playerId = state.unsoldPool[state.unsoldCurrentIndex];
        const player   = state.players[playerId];
        const team     = state.teams[teamId];
        if (!player || !team) break;

        const updatedPlayers = [...(team.players || []), { playerId, soldPrice: state.unsoldCurrentBid }];
        const updatedPurse   = parseFloat((team.purseLeft - state.unsoldCurrentBid).toFixed(2));
        await updateTeam(roomId, teamId, { players: updatedPlayers, purseLeft: updatedPurse });
        await logBidEvent(roomId, { type: "sold", playerId, playerName: player.name, teamId, teamName: team.name, amount: state.unsoldCurrentBid });

        const nextIdx    = state.unsoldCurrentIndex + 1;
        const isFinished = nextIdx >= state.unsoldPool.length;
        const nextId     = isFinished ? null : state.unsoldPool[nextIdx];
        const nextPlayer = nextId ? state.players[nextId] : null;
        const newUnsoldPool = state.unsoldPool.filter((id) => id !== playerId);
        await updateAuctionState(roomId, {
          soldPlayers: { ...state.soldPlayers, [playerId]: { teamId, soldPrice: state.unsoldCurrentBid } },
          unsoldPool: newUnsoldPool,
          unsoldCurrentIndex: nextIdx,
          unsoldCurrentBid: nextPlayer?.basePrice || 0,
          phase: isFinished ? "complete" : "unsold",
          isFinished,
        });
        break;
      }

      case ACTIONS.SKIP_UNSOLD: {
        const nextIdx    = state.unsoldCurrentIndex + 1;
        const isFinished = nextIdx >= state.unsoldPool.length;
        const nextId     = isFinished ? null : state.unsoldPool[nextIdx];
        const nextPlayer = nextId ? state.players[nextId] : null;
        await updateAuctionState(roomId, {
          unsoldCurrentIndex: nextIdx,
          unsoldCurrentBid: nextPlayer?.basePrice || 0,
          phase: isFinished ? "complete" : "unsold",
          isFinished,
        });
        break;
      }

      case ACTIONS.SET_UNSOLD_BID:
        await updateAuctionState(roomId, { unsoldCurrentBid: action.payload });
        break;

      case ACTIONS.SET_CAPTAIN: {
        const { teamId, playerId } = action.payload;
        const t  = state.teams[teamId];
        const vc = t?.viceCaptain === playerId ? null : t?.viceCaptain;
        await updateTeam(roomId, teamId, { captain: playerId, viceCaptain: vc });
        break;
      }

      case ACTIONS.SET_VICE_CAPTAIN: {
        const { teamId, playerId } = action.payload;
        const t = state.teams[teamId];
        const c = t?.captain === playerId ? null : t?.captain;
        await updateTeam(roomId, teamId, { viceCaptain: playerId, captain: c });
        break;
      }

      case ACTIONS.RELEASE_PLAYER: {
        const { playerId } = action.payload;
        const soldInfo = state.soldPlayers[playerId];
        if (!soldInfo) break;
        const { teamId, soldPrice } = soldInfo;
        const team = state.teams[teamId];
        const updatedPlayers = (team.players || []).filter((p) => p.playerId !== playerId);
        const updatedPurse   = parseFloat((team.purseLeft + soldPrice).toFixed(2));
        await updateTeam(roomId, teamId, {
          players: updatedPlayers, purseLeft: updatedPurse,
          captain: team.captain === playerId ? null : team.captain,
          viceCaptain: team.viceCaptain === playerId ? null : team.viceCaptain,
        });
        const { [playerId]: _r, ...remainingSold } = state.soldPlayers;
        await updateAuctionState(roomId, {
          soldPlayers: remainingSold,
          unsoldPool: [...state.unsoldPool, playerId],
        });
        break;
      }

      case ACTIONS.START_TIMER:
        setState((prev) => ({ ...prev, isTimerRunning: true }));
        break;
      case ACTIONS.STOP_TIMER:
        setState((prev) => ({ ...prev, isTimerRunning: false }));
        break;
      case ACTIONS.RESET_TIMER:
        setState((prev) => ({
          ...prev,
          timerSeconds: action.payload ?? (state.roomConfig?.timerSeconds || 30),
          isTimerRunning: false,
        }));
        break;

      default:
        break;
    }
  }, [state]);

  const setPlayers = useCallback((players) => {
    setState((prev) => ({ ...prev, players }));
  }, []);

  const clearValidationError = useCallback(() => {
    setState((prev) => ({ ...prev, validationError: null }));
  }, []);

  const compatState = {
    ...state,
    auctionStarted:  state.isStarted,
    // Unlock results as soon as main auction is done (unsold_check, unsold, or complete)
    auctionFinished: state.isFinished || ["complete", "unsold_check", "unsold"].includes(state.phase),
    unsoldPlayers:   state.unsoldPool,
    unsoldQueue:     state.unsoldPool.map((id) => state.players[id]).filter(Boolean),
    unsoldFinished:  state.phase === "complete",
    currentPlayer:   state.players[state.playerQueue[state.currentPlayerIndex]] || null,
  };

  return (
    <AuctionContext.Provider value={{ state: compatState, dispatch, setPlayers, clearValidationError }}>
      {children}
    </AuctionContext.Provider>
  );
}

export function useAuction() {
  const ctx = useContext(AuctionContext);
  if (!ctx) throw new Error("useAuction must be used within AuctionProvider");
  return ctx;
}
