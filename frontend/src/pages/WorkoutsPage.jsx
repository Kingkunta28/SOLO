import { useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Line, Radar } from "react-chartjs-2";
import toast from "react-hot-toast";
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  RadialLinearScale,
  Tooltip,
} from "chart.js";
import api from "../api/api";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  RadialLinearScale,
  Tooltip,
  Legend,
  Filler
);

const STATUS_COLORS = {
  Progressing: "status-progressing",
  Maintaining: "status-maintaining",
  Deloading: "status-deloading",
};

const DEFAULT_PROFILE = {
  fitness_goal: "hybrid",
  experience_level: "beginner",
  available_days_per_week: 4,
  equipment_available: {
    bodyweight: true,
    resistance_bands: false,
    dumbbells: false,
    pull_up_bar: false,
  },
};

function parseDefaultReps(repRange) {
  const numbers = (repRange || "").match(/\d+/g);
  if (!numbers?.length) return 10;
  return Number(numbers[numbers.length - 1]);
}

function FatigueRing({ value = 0 }) {
  const normalized = Math.max(0, Math.min(10, Number(value)));
  const pct = (normalized / 10) * 100;
  return (
    <div className="fatigue-ring-wrap">
      <svg viewBox="0 0 120 120" className="fatigue-ring-svg">
        <circle cx="60" cy="60" r="48" stroke="#1e293b" strokeWidth="10" fill="none" />
        <circle
          cx="60"
          cy="60"
          r="48"
          stroke="#22d3ee"
          strokeWidth="10"
          fill="none"
          strokeDasharray={301.59}
          strokeDashoffset={301.59 - (301.59 * pct) / 100}
          strokeLinecap="round"
        />
      </svg>
      <div className="fatigue-ring-center">
        <div>
          <p className="fatigue-score">{normalized.toFixed(1)}</p>
          <p className="muted">Fatigue</p>
        </div>
      </div>
    </div>
  );
}

function WorkoutSkeleton() {
  return (
    <div className="workout-skeleton-list">
      {[...Array(4)].map((_, index) => (
        <div key={index} className="workout-skeleton-card" />
      ))}
    </div>
  );
}

function WorkoutsPage() {
  const [profileForm, setProfileForm] = useState(DEFAULT_PROFILE);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [expandedSession, setExpandedSession] = useState(null);
  const [difficultyBySession, setDifficultyBySession] = useState({});
  const [notesBySession, setNotesBySession] = useState({});
  const [setsBySession, setSetsBySession] = useState({});
  const [restTimer, setRestTimer] = useState({ sessionId: null, remaining: 0 });

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const response = await api.get("/workouts/dashboard/");
      setDashboard(response.data);
      setNeedsProfile(false);
    } catch (error) {
      if (error.response?.status === 404) {
        setNeedsProfile(true);
      } else {
        toast.error(error.response?.data?.detail || "Failed to load workouts.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (restTimer.remaining <= 0) return;
    const id = setInterval(() => {
      setRestTimer((prev) => ({ ...prev, remaining: prev.remaining - 1 }));
    }, 1000);
    return () => clearInterval(id);
  }, [restTimer.remaining]);

  useEffect(() => {
    if (restTimer.remaining === 0 && restTimer.sessionId) {
      toast.success("Rest timer complete. Next set.");
      setRestTimer({ sessionId: null, remaining: 0 });
    }
  }, [restTimer.remaining, restTimer.sessionId]);

  const startProgram = async () => {
    setSavingProfile(true);
    try {
      await api.post("/workouts/profile/", profileForm);
      await api.post("/workouts/initialize/");
      toast.success("Adaptive plan generated.");
      await loadDashboard();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Could not initialize workout plan.");
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleSet = (sessionId, exerciseName, setIndex, defaultReps) => {
    setSetsBySession((prev) => {
      const sessionState = prev[sessionId] || {};
      const exerciseState = sessionState[exerciseName] || [];
      const updated = [...exerciseState];
      updated[setIndex] = updated[setIndex] ? 0 : defaultReps;
      return {
        ...prev,
        [sessionId]: {
          ...sessionState,
          [exerciseName]: updated,
        },
      };
    });
  };

  const completeSession = async (session) => {
    const difficulty = Number(difficultyBySession[session.id] || 7);
    const notes = notesBySession[session.id] || "";
    try {
      const response = await api.post(`/workouts/sessions/${session.id}/complete/`, {
        perceived_difficulty: difficulty,
        notes,
      });
      toast.success(`Session complete. +${response.data.xp_gained} XP`);
      if (response.data.week_completed_now) {
        confetti({ particleCount: 120, spread: 90, origin: { y: 0.65 } });
        toast.success("Week complete. Home Warrior bonus unlocked.");
      }
      await loadDashboard();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Could not complete session.");
    }
  };

  const volumeChart = useMemo(() => {
    const points = dashboard?.charts?.volume_over_time || [];
    return {
      labels: points.map((x) => x.label),
      datasets: [
        {
          label: "Total Sets",
          data: points.map((x) => x.total_sets),
          borderColor: "#22d3ee",
          backgroundColor: "rgba(34,211,238,0.2)",
          fill: true,
          tension: 0.35,
        },
      ],
    };
  }, [dashboard]);

  const fatigueChart = useMemo(() => {
    const points = dashboard?.charts?.fatigue_trend || [];
    return {
      labels: points.map((x) => x.date.slice(5)),
      datasets: [
        {
          label: "Fatigue",
          data: points.map((x) => x.fatigue),
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245,158,11,0.22)",
          fill: true,
          tension: 0.35,
        },
      ],
    };
  }, [dashboard]);

  const radarChart = useMemo(() => {
    const emphasis = dashboard?.charts?.muscle_emphasis || { push: 0, pull: 0, legs: 0, core: 0 };
    return {
      labels: ["Push", "Pull", "Legs", "Core"],
      datasets: [
        {
          label: "Muscle Emphasis",
          data: [emphasis.push, emphasis.pull, emphasis.legs, emphasis.core],
          backgroundColor: "rgba(6,182,212,0.24)",
          borderColor: "#06b6d4",
          pointBackgroundColor: "#22d3ee",
        },
      ],
    };
  }, [dashboard]);

  if (loading) {
    return (
      <main className="dashboard">
        <WorkoutSkeleton />
      </main>
    );
  }

  if (needsProfile) {
    return (
      <main className="dashboard">
        <section className="glass-card">
          <h1 className="card-title">Discipline Weapon - Final Evolution</h1>
          <p className="muted">Configure your adaptive home-only workout profile.</p>
          <div className="dashboard-grid" style={{ marginTop: "12px" }}>
            <label>
              Goal
              <select
                style={{ marginTop: "8px" }}
                value={profileForm.fitness_goal}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, fitness_goal: e.target.value }))}
              >
                <option value="muscle_gain">Muscle Gain</option>
                <option value="fat_loss">Fat Loss</option>
                <option value="endurance">Endurance</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </label>
            <label>
              Experience
              <select
                style={{ marginTop: "8px" }}
                value={profileForm.experience_level}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, experience_level: e.target.value }))}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            <label>
              Days per week
              <input
                type="number"
                min={2}
                max={7}
                style={{ marginTop: "8px" }}
                value={profileForm.available_days_per_week}
                onChange={(e) =>
                  setProfileForm((prev) => ({
                    ...prev,
                    available_days_per_week: Number(e.target.value || 4),
                  }))
                }
              />
            </label>
            <div className="workout-equipment">
              <p>Equipment</p>
              {["resistance_bands", "dumbbells", "pull_up_bar"].map((item) => (
                <label key={item} className="workout-check">
                  <input
                    type="checkbox"
                    checked={Boolean(profileForm.equipment_available[item])}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        equipment_available: {
                          ...prev.equipment_available,
                          [item]: e.target.checked,
                        },
                      }))
                    }
                  />
                  {item.replace("_", " ")}
                </label>
              ))}
              <p className="muted">Bodyweight is always enabled.</p>
            </div>
          </div>
          <button className="btn btn-cyan" style={{ marginTop: "14px" }} onClick={startProgram} disabled={savingProfile}>
            {savingProfile ? "Generating..." : "Generate Adaptive Plan"}
          </button>
        </section>
      </main>
    );
  }

  if (!dashboard) {
    return <main className="page-center">Unable to load workouts.</main>;
  }

  const statusClass = STATUS_COLORS[dashboard.adaptive_status] || "status-progressing";

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Adaptive Workouts</h1>
          <p className="muted">Home-only intelligent training progression.</p>
        </div>
        <div className="workout-nav">
          <Link to="/daily-workout" className="btn btn-ghost">
            Daily Workout Page
          </Link>
          <Link to="/dashboard" className="btn btn-ghost">
            Dashboard
          </Link>
        </div>
      </header>

      <div className="workout-kpis">
        <section className="glass-card">
          <p className="muted">Current Week</p>
          <h2 className="card-title">Week {dashboard.current_week}</h2>
          <p className="muted">Phase {dashboard.phase}</p>
        </section>
        <section className="glass-card">
          <p className="muted">Weekly Progress</p>
          <div className="progress-wrap">
            <motion.div className="progress-fill" initial={{ width: 0 }} animate={{ width: `${dashboard.weekly_progress_percent}%` }} />
          </div>
          <p className="muted" style={{ marginTop: "8px" }}>
            {dashboard.weekly_progress_percent.toFixed(1)}%
          </p>
        </section>
        <section className="glass-card">
          <p className="muted">Adaptive Status</p>
          <p className={`adaptive-status ${statusClass}`}>{dashboard.adaptive_status}</p>
        </section>
        <section className="glass-card workout-fatigue-card">
          <FatigueRing value={dashboard.profile.fatigue_score} />
        </section>
      </div>

      <section className="dashboard-grid">
        <div className="span-2 session-stack">
          <AnimatePresence initial={false}>
            {dashboard.sessions.map((session) => {
              const isOpen = expandedSession === session.id;
              return (
                <motion.article
                  layout
                  key={session.id}
                  className={`glass-card ${session.completed ? "workout-session-completed" : "workout-session"}`}
                >
                  <button className="workout-session-header" onClick={() => setExpandedSession(isOpen ? null : session.id)}>
                    <div>
                      <p className="muted">Day {session.day_number}</p>
                      <h3 className="card-title">
                        {session.exercises[0]?.name ? `${session.exercises.length} Exercises` : "Session"}
                      </h3>
                    </div>
                    <span className="muted">{session.completed ? "Completed" : "Open"}</span>
                  </button>

                  <AnimatePresence>
                    {isOpen ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="workout-session-body"
                      >
                        {session.exercises.map((exercise) => (
                          <div key={exercise.name} className="workout-exercise">
                            <div className="workout-exercise-top">
                              <p>{exercise.name}</p>
                              <button
                                className="btn btn-ghost"
                                onClick={() =>
                                  setRestTimer({
                                    sessionId: session.id,
                                    remaining: Number(exercise.rest_seconds || 60),
                                  })
                                }
                              >
                                {restTimer.sessionId === session.id && restTimer.remaining > 0
                                  ? `${restTimer.remaining}s`
                                  : `Rest ${exercise.rest_seconds}s`}
                              </button>
                            </div>
                            <p className="muted">
                              {exercise.sets} sets · {exercise.reps}
                            </p>
                            <div className="workout-sets">
                              {[...Array(exercise.sets)].map((_, idx) => {
                                const checked = Boolean(setsBySession[session.id]?.[exercise.name]?.[idx]);
                                return (
                                  <label key={`${exercise.name}-set-${idx}`} className={`btn ${checked ? "btn-cyan" : "btn-ghost"}`}>
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      style={{ marginRight: "6px" }}
                                      onChange={() =>
                                        toggleSet(session.id, exercise.name, idx, parseDefaultReps(exercise.reps))
                                      }
                                    />
                                    Set {idx + 1}
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        {!session.completed ? (
                          <div className="workout-complete-panel">
                            <label>
                              Difficulty (1-10)
                              <input
                                type="range"
                                min={1}
                                max={10}
                                value={difficultyBySession[session.id] || 7}
                                onChange={(e) =>
                                  setDifficultyBySession((prev) => ({
                                    ...prev,
                                    [session.id]: Number(e.target.value),
                                  }))
                                }
                              />
                            </label>
                            <textarea
                              placeholder="Session notes"
                              value={notesBySession[session.id] || ""}
                              onChange={(e) =>
                                setNotesBySession((prev) => ({
                                  ...prev,
                                  [session.id]: e.target.value,
                                }))
                              }
                            />
                            <button className="btn btn-cyan" onClick={() => completeSession(session)}>
                              Complete Session
                            </button>
                          </div>
                        ) : (
                          <p className="muted">Completed with glow bonus active.</p>
                        )}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>

        <div className="chart-stack">
          <section className="glass-card">
            <h3 className="card-title">Volume Over Time</h3>
            <Line data={volumeChart} />
          </section>
          <section className="glass-card">
            <h3 className="card-title">Fatigue Trend</h3>
            <Line data={fatigueChart} />
          </section>
          <section className="glass-card">
            <h3 className="card-title">Muscle Emphasis</h3>
            <Radar data={radarChart} />
          </section>
        </div>
      </section>
    </main>
  );
}

export default WorkoutsPage;
