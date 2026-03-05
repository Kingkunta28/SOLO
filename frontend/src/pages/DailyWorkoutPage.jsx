import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/api";

function parseDefaultReps(repRange) {
  const numbers = (repRange || "").match(/\d+/g);
  if (!numbers?.length) return 10;
  return Number(numbers[numbers.length - 1]);
}

function formatCountdown(msLeft) {
  const totalSeconds = Math.max(0, Math.floor(msLeft / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function DailyWorkoutPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [difficulty, setDifficulty] = useState(7);
  const [notes, setNotes] = useState("");
  const [setsByExercise, setSetsByExercise] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [lastResetTrigger, setLastResetTrigger] = useState(null);

  const loadDailyWorkout = async () => {
    setLoading(true);
    try {
      const response = await api.get("/workouts/daily/");
      setData(response.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load daily workout.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDailyWorkout();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const nextResetTs = data?.next_reset_at ? new Date(data.next_reset_at).getTime() : null;
  useEffect(() => {
    if (!nextResetTs) return;
    if (now < nextResetTs) return;
    if (lastResetTrigger === nextResetTs) return;
    setLastResetTrigger(nextResetTs);
    loadDailyWorkout();
  }, [now, nextResetTs, lastResetTrigger]);

  const toggleSet = (exerciseName, setIndex, defaultReps) => {
    setSetsByExercise((prev) => {
      const exerciseSets = [...(prev[exerciseName] || [])];
      exerciseSets[setIndex] = exerciseSets[setIndex] ? 0 : defaultReps;
      return { ...prev, [exerciseName]: exerciseSets };
    });
  };

  const completeSession = async () => {
    if (!data?.session) return;
    setSubmitting(true);
    try {
      const response = await api.post(`/workouts/sessions/${data.session.id}/complete/`, {
        perceived_difficulty: difficulty,
        notes,
      });
      toast.success(`Completed. +${response.data.xp_gained} XP`);
      if (response.data.week_completed_now) {
        toast.success("Full week complete. Home Warrior unlocked.");
      }
      await loadDailyWorkout();
      setNotes("");
      setDifficulty(7);
      setSetsByExercise({});
    } catch (err) {
      toast.error(err.response?.data?.detail || "Could not complete workout.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <main className="page-center">Loading daily workout...</main>;
  }

  if (!data?.session) {
    return (
      <main className="dashboard">
        <div className="glass-card">
          <h2 className="card-title">Daily Workout</h2>
          <p className="muted">{error || "No daily session available."}</p>
          <div style={{ marginTop: "12px", display: "flex", gap: "8px" }}>
            <Link to="/workouts" className="btn btn-cyan">
              Open Full Workouts
            </Link>
            <Link to="/dashboard" className="btn btn-ghost">
              Back Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { session } = data;
  const serverReset = nextResetTs;
  const localMidnight = (() => {
    const d = new Date();
    d.setHours(24, 0, 0, 0);
    return d.getTime();
  })();
  const effectiveResetTs = serverReset || localMidnight;
  const countdown = formatCountdown(effectiveResetTs - now);
  const nextResetLabel = new Date(effectiveResetTs).toLocaleTimeString();

  return (
    <main className="dashboard">
      <section className="daily-timer-hero glass-card">
        <p className="daily-timer-label">NEW DAILY WORKOUT IN</p>
        <h2 className="daily-timer-count">{countdown}</h2>
        <p className="muted">Resets exactly at 00:00 ({nextResetLabel})</p>
      </section>

      <header className="dashboard-header">
        <div>
          <h1>Daily Workout</h1>
          <p className="muted">
            Week {data.current_week} | Phase {data.phase} | Fatigue {Number(data.fatigue_score).toFixed(1)}
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <Link to="/workouts" className="btn btn-ghost">
            Full Workouts
          </Link>
          <Link to="/dashboard" className="btn btn-ghost">
            Dashboard
          </Link>
        </div>
      </header>

      <section className="glass-card">
        <h3 className="card-title">Today Session (Day {session.day_number})</h3>
        {session.exercises.map((exercise) => (
          <article key={exercise.name} className="quest-item" style={{ marginBottom: "10px", display: "block" }}>
            <h4>{exercise.name}</h4>
            <p className="muted">
              {exercise.sets} sets | {exercise.reps} reps | Rest {exercise.rest_seconds}s
            </p>
            <p className="muted">{exercise.progression_note}</p>
            <div style={{ marginTop: "8px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {[...Array(exercise.sets)].map((_, idx) => {
                const checked = Boolean(setsByExercise[exercise.name]?.[idx]);
                return (
                  <label key={`${exercise.name}-${idx}`} className={`btn ${checked ? "btn-cyan" : "btn-ghost"}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      style={{ marginRight: "6px" }}
                      onChange={() => toggleSet(exercise.name, idx, parseDefaultReps(exercise.reps))}
                    />
                    Set {idx + 1}
                  </label>
                );
              })}
            </div>
          </article>
        ))}

        {!session.completed ? (
          <>
            <label>
              Difficulty: {difficulty}
              <input type="range" min={1} max={10} value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))} />
            </label>
            <textarea placeholder="Session notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <button className="btn btn-cyan" onClick={completeSession} disabled={submitting}>
              {submitting ? "Completing..." : "Complete Daily Workout"}
            </button>
          </>
        ) : (
          <p className="muted">This daily workout is already completed.</p>
        )}
      </section>
    </main>
  );
}

export default DailyWorkoutPage;
