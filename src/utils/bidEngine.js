// ─── Bid Engine ───────────────────────────────────────────────────────────────
// All amounts are stored in CRORES (e.g. 2.5 = 2.5 Crores)
// Spec: Base→1Cr = +5L (0.05Cr); 1Cr→3Cr = +10L (0.10Cr); >3Cr = +0.25Cr

export const BID_TIERS = [
  { below: 1,   increment: 0.05 },  // < 1 Crore  → +5 Lakhs
  { below: 3,   increment: 0.10 },  // 1–3 Crore  → +10 Lakhs
  { below: Infinity, increment: 0.25 }, // > 3 Crore → +25 Lakhs
];

/**
 * Returns the increment step for the given bid amount.
 */
export function getBidIncrement(currentBid) {
  const tier = BID_TIERS.find((t) => currentBid < t.below);
  return tier ? tier.increment : 0.25;
}

/**
 * Returns the next (higher) bid.
 */
export function getNextBid(currentBid) {
  return parseFloat((currentBid + getBidIncrement(currentBid)).toFixed(2));
}

/**
 * Returns the previous (lower) bid, floored at basePrice.
 */
export function getPrevBid(currentBid, basePrice) {
  // Determine the correct decrement (use tier of one step below current)
  const dec = getBidIncrement(Math.max(basePrice, currentBid - 0.01));
  return parseFloat(Math.max(basePrice, currentBid - dec).toFixed(2));
}

/**
 * Format a Crore amount for display.
 * < 1 Crore → "₹X L" | >= 1 Crore → "₹X.XX Cr"
 */
export function formatBid(crores) {
  if (crores < 1) {
    return `₹${Math.round(crores * 100)} L`;
  }
  return `₹${crores.toFixed(2)} Cr`;
}

/**
 * Returns true if bid satisfies minimum increment over current.
 */
export function isValidBidRaise(currentBid, newBid) {
  const inc = getBidIncrement(currentBid);
  return newBid >= parseFloat((currentBid + inc).toFixed(2));
}
