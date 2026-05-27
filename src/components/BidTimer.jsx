import { useEffect, useRef, useState } from "react";

/**
 * BidTimer — local countdown with Firestore-driven reset/start/stop via props.
 */
export default function BidTimer({ seconds, isRunning, onExpire }) {
  const [remaining, setRemaining] = useState(seconds);
  const timerRef = useRef(null);

  useEffect(() => { setRemaining(seconds); }, [seconds]);

  useEffect(() => {
    clearInterval(timerRef.current);
    if (!isRunning) return;
    timerRef.current = setInterval(() => {
      setRemaining((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          onExpire?.();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [isRunning, onExpire]);

  const pct    = Math.min(100, (remaining / (seconds || 30)) * 100);
  const urgent = remaining <= 10;
  const color  = urgent ? "#ff4d4d" : remaining <= 20 ? "#FFD700" : "#4caf50";

  return (
    <div style={{ textAlign: "center" }}>
      <div style={{
        fontSize: "2.2rem", fontWeight: 900, fontFamily: "monospace",
        color, transition: "color 0.3s",
        animation: urgent ? "pulse 0.6s ease-in-out infinite" : "none",
      }}>
        {String(remaining).padStart(2, "0")}s
      </div>
      <div style={{ height: 6, background: "#1a1a2e", borderRadius: 3, overflow: "hidden", marginTop: 4 }}>
        <div style={{
          height: "100%", width: `${pct}%`, background: color,
          transition: "width 1s linear, background 0.3s",
          borderRadius: 3,
        }} />
      </div>
    </div>
  );
}
