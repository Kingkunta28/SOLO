import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { useEffect } from "react";

function BadgeUnlockPopup({ badge, onClose }) {
  useEffect(() => {
    if (!badge) {
      return undefined;
    }
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.2 },
      colors: ["#22d3ee", "#a78bfa", "#60a5fa"],
    });
    const timer = setTimeout(onClose, 2600);
    return () => clearTimeout(timer);
  }, [badge, onClose]);

  if (!badge) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.98 }}
      className="pointer-events-none fixed bottom-6 right-6 z-50 max-w-xs rounded-xl border border-cyan-300/60 bg-slate-950/95 p-4 shadow-[0_0_24px_rgba(34,211,238,0.35)]"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-cyan-200">Badge Unlocked</p>
      <h4 className="mt-1 text-lg font-semibold text-white">{badge.name}</h4>
      <p className="mt-1 text-sm text-slate-300">{badge.description}</p>
    </motion.div>
  );
}

export default BadgeUnlockPopup;
