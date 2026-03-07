import { motion } from "framer-motion";

function BadgeCard({ badge }) {
  const progressPercent = badge.progress_total
    ? Math.min(100, (badge.progress_current / badge.progress_total) * 100)
    : 0;

  return (
    <motion.article
      whileHover={{ y: -2, scale: 1.01 }}
      className={`rounded-xl border p-3 transition-all ${
        badge.unlocked
          ? "border-cyan-300/55 bg-cyan-300/10 shadow-[0_0_18px_rgba(34,211,238,0.28)]"
          : "border-slate-500/35 bg-slate-900/45 opacity-80"
      }`}
      title={!badge.unlocked ? `${badge.description} (${badge.progress_current}/${badge.progress_total})` : badge.description}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-slate-100">{badge.name}</h4>
          <p className="mt-1 text-xs text-slate-300">{badge.description}</p>
        </div>
        <div
          className={`rounded-lg px-2 py-1 text-xs font-semibold uppercase tracking-wide ${
            badge.unlocked ? "bg-cyan-300/25 text-cyan-100" : "bg-slate-700/60 text-slate-300"
          }`}
        >
          {badge.unlocked ? "Unlocked" : "Locked"}
        </div>
      </div>
      {!badge.unlocked ? (
        <div className="mt-3">
          <p className="mb-1 text-xs text-slate-300">
            Progress: {badge.progress_current} / {badge.progress_total}
          </p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-700/70">
            <div className="h-full bg-gradient-to-r from-cyan-400 to-violet-400" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      ) : null}
    </motion.article>
  );
}

export default BadgeCard;
