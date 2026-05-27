import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

// ─── CSV Export ───────────────────────────────────────────────────────────────
function arrayToCSV(rows) {
  return rows
    .map((row) =>
      row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");
}

function downloadCSV(content, filename) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  saveAs(blob, filename);
}

// ─── Excel Export ─────────────────────────────────────────────────────────────
function downloadExcel(worksheets, filename) {
  const wb = XLSX.utils.book_new();
  worksheets.forEach(({ name, data }) => {
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, name);
  });
  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  saveAs(new Blob([buf], { type: "application/octet-stream" }), filename);
}

// ─── Bid Log Export ───────────────────────────────────────────────────────────
export function exportBidLogCSV(bidHistory, filename = "bid_log.csv") {
  const headers = ["Timestamp", "Player", "Team", "Amount (Cr)", "Event Type"];
  const rows = bidHistory.map((b) => [
    b.timestamp ? new Date(b.timestamp).toLocaleString() : "",
    b.playerName || b.playerId,
    b.teamName || b.teamId,
    b.amount,
    b.type,
  ]);
  downloadCSV(arrayToCSV([headers, ...rows]), filename);
}

// ─── Results Export ───────────────────────────────────────────────────────────
export function exportResultsCSV(scores, filename = "auction_results.csv") {
  const headers = [
    "Rank", "Team", "IPL Points", "Captain Bonus", "VC Bonus",
    "Record Bonus", "Purse Bonus", "Penalties", "Total Score",
  ];
  const rows = scores.map((s, i) => [
    i + 1,
    s.team.name,
    s.iplPoints,
    s.captainBonus,
    s.vcBonus,
    s.recordBonus,
    s.purseBonus,
    s.penaltyPoints,
    s.totalScore,
  ]);
  downloadCSV(arrayToCSV([headers, ...rows]), filename);
}

// ─── Team Spending Export ─────────────────────────────────────────────────────
export function exportTeamSpendingCSV(teams, allPlayers, filename = "team_spending.csv") {
  const headers = ["Team", "Player", "Role", "Overseas", "Sold Price (Cr)", "IPL Points"];
  const rows = [];
  Object.values(teams).forEach((team) => {
    (team.players || []).forEach(({ playerId, soldPrice }) => {
      const p = allPlayers[playerId];
      if (!p) return;
      rows.push([
        team.name,
        p.name,
        p.type,
        p.isOverseas ? "Yes" : "No",
        soldPrice,
        p.iplPerformancePoints,
      ]);
    });
  });
  downloadCSV(arrayToCSV([headers, ...rows]), filename);
}

// ─── Full Excel Export (multi-sheet) ─────────────────────────────────────────
export function exportFullExcel(scores, teams, allPlayers, bidHistory, roomName = "Auction") {
  const resultsHeaders = [
    "Rank", "Team", "IPL Points", "Captain Bonus", "VC Bonus",
    "Record Bonus", "Purse Bonus", "Penalties", "Total Score",
  ];
  const resultsRows = scores.map((s, i) => [
    i + 1, s.team.name, s.iplPoints, s.captainBonus, s.vcBonus,
    s.recordBonus, s.purseBonus, s.penaltyPoints, s.totalScore,
  ]);

  const spendingHeaders = ["Team", "Player", "Role", "Overseas", "Sold Price (Cr)", "IPL Points"];
  const spendingRows = [];
  Object.values(teams).forEach((team) => {
    (team.players || []).forEach(({ playerId, soldPrice }) => {
      const p = allPlayers[playerId];
      if (!p) return;
      spendingRows.push([team.name, p.name, p.type, p.isOverseas ? "Yes" : "No", soldPrice, p.iplPerformancePoints]);
    });
  });

  const bidHeaders = ["Timestamp", "Player", "Team", "Amount (Cr)", "Event"];
  const bidRows = bidHistory.map((b) => [
    b.timestamp ? new Date(b.timestamp).toLocaleString() : "",
    b.playerName || b.playerId,
    b.teamName || b.teamId,
    b.amount,
    b.type,
  ]);

  downloadExcel(
    [
      { name: "Results", data: [resultsHeaders, ...resultsRows] },
      { name: "Team Squads", data: [spendingHeaders, ...spendingRows] },
      { name: "Bid Log", data: [bidHeaders, ...bidRows] },
    ],
    `${roomName}_auction_results.xlsx`
  );
}
