import { useEffect, useMemo, useState } from "react";

function formatCountdown(msLeft) {
  const totalSeconds = Math.max(0, Math.floor(msLeft / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function GlobalCountdown() {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const nextMidnight = useMemo(() => {
    const d = new Date();
    d.setHours(24, 0, 0, 0);
    return d.getTime();
  }, [now]);

  return (
    <div className="global-countdown">
      <p className="global-countdown-label">Next Daily Reset 00:00</p>
      <p className="global-countdown-time">{formatCountdown(nextMidnight - now)}</p>
    </div>
  );
}

export default GlobalCountdown;

