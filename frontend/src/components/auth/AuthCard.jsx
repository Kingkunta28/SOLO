import { AnimatePresence, motion } from "framer-motion";

function AuthCard({ isFlipped, front, back }) {
  return (
    <motion.section
      className="auth-3d-scene relative w-full max-w-[420px]"
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
      whileHover={{ y: -2 }}
      aria-live="polite"
    >
      <motion.div
        className="auth-3d-card relative h-[min(600px,calc(100dvh-1.25rem))] w-full sm:h-[min(620px,calc(100dvh-2rem))]"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.8, ease: [0.45, 0.05, 0.15, 0.95] }}
      >
        <div
          className={`auth-face absolute inset-0 rounded-3xl border border-cyan-300/25 bg-slate-900/45 p-5 shadow-[0_20px_80px_rgba(14,116,144,0.3)] backdrop-blur-xl sm:p-6 ${
            isFlipped ? "pointer-events-none" : ""
          }`}
        >
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-cyan-300/12 via-transparent to-violet-400/10" />
          <div className="absolute inset-[1px] rounded-[calc(1.5rem-1px)] border border-white/10" />
          <div className="no-scrollbar relative z-10 h-full overflow-y-auto pr-1">
            <AnimatePresence mode="wait">{!isFlipped ? <div key="front">{front}</div> : null}</AnimatePresence>
          </div>
        </div>

        <div
          className={`auth-face auth-face-back absolute inset-0 rounded-3xl border border-violet-300/30 bg-slate-900/60 p-5 shadow-[0_20px_80px_rgba(124,58,237,0.22)] backdrop-blur-xl sm:p-6 ${
            !isFlipped ? "pointer-events-none" : ""
          }`}
        >
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-violet-300/12 via-transparent to-cyan-300/12" />
          <div className="absolute inset-[1px] rounded-[calc(1.5rem-1px)] border border-white/10" />
          <div className="no-scrollbar relative z-10 h-full overflow-y-auto pr-1">
            <AnimatePresence mode="wait">{isFlipped ? <div key="back">{back}</div> : null}</AnimatePresence>
          </div>
        </div>
      </motion.div>
    </motion.section>
  );
}

export default AuthCard;
