import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import BadgeGrid from "../components/BadgeGrid";
import Card from "../components/Card";
import QuestList from "../components/QuestList";
import RelapseModal from "../components/RelapseModal";
import StatsGrid from "../components/StatsGrid";
import StatsRadarChart from "../components/StatsRadarChart";
import XPChart from "../components/XPChart";
import { useAuth } from "../context/AuthContext";

function DashboardPage() {
  const { logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [relapseOpen, setRelapseOpen] = useState(false);

  const loadDashboard = async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    }
    try {
      const response = await api.get("/dashboard/");
      setData(response.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load dashboard.");
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadDashboard(true);
  }, []);

  const handleCompleteQuest = async (questId) => {
    setActionLoading(true);
    try {
      await api.post(`/quests/${questId}/complete/`);
      await loadDashboard(false);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not complete quest.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRelapse = async (triggerText) => {
    setActionLoading(true);
    try {
      await api.post("/retention/relapse/", { trigger_text: triggerText });
      await loadDashboard(false);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not log reflection.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="page-center">Loading dashboard...</div>;
  }
  if (!data) {
    return <div className="page-center">{error || "No dashboard data."}</div>;
  }

  const { profile, daily_quests: quests, reflections, xp_history: xpHistory, badges, weekly_goal: weeklyGoal } = data;

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Discipline Weapon</h1>
          <p className="muted">
            Rank: <strong>{profile.rank}</strong> | Shadow Level: <strong>{profile.shadow_level}</strong>
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <Link className="btn btn-ghost" to="/daily-workout">
            Daily Workout
          </Link>
          <Link className="btn btn-ghost" to="/workouts">
            Adaptive Workouts
          </Link>
          <button className="btn btn-ghost" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {error ? <p className="error-text">{error}</p> : null}

      <section className="dashboard-grid">
        <Card title="Level Progress">
          <p className="level-line">
            Level <strong>{profile.level}</strong>
          </p>
          <p className="muted">
            XP: {profile.xp}/{profile.xp_required} ({profile.total_xp_earned} total)
          </p>
          <div className="progress-wrap">
            <div className="progress-fill" style={{ width: `${profile.xp_progress_percent}%` }} />
          </div>
        </Card>

        <Card title="Retention">
          <p>Current Streak: {profile.retention_streak} days</p>
          <p>Longest Streak: {profile.longest_streak} days</p>
          <button className="btn btn-cyan" onClick={() => setRelapseOpen(true)}>
            Log Relapse Reflection
          </button>
        </Card>

        <Card title="Weekly Boss">
          <p>
            Quests completed this week: {profile.weekly_completed}/{weeklyGoal}
          </p>
          <div className="progress-wrap">
            <div className="progress-fill" style={{ width: `${Math.min(100, (profile.weekly_completed / weeklyGoal) * 100)}%` }} />
          </div>
          <p className="muted">Reach 15 to earn +200 XP and Weekly Conqueror.</p>
        </Card>

        <Card title="Stats">
          <StatsGrid profile={profile} />
        </Card>

        <Card title="Daily Quests" className="span-2">
          <QuestList quests={quests} onComplete={handleCompleteQuest} actionLoading={actionLoading} />
        </Card>

        <Card title="XP History" className="span-2">
          <XPChart history={xpHistory} />
        </Card>

        <Card title="Stats Radar">
          <StatsRadarChart profile={profile} />
        </Card>

        <Card title="Badges">
          <BadgeGrid badges={badges} />
        </Card>

        <Card title="Reflection History" className="span-2">
          <div className="reflection-list">
            {reflections.map((item) => (
              <article key={item.id} className="reflection-item">
                <p>{item.trigger_text}</p>
                <span>{new Date(item.created_at).toLocaleString()}</span>
              </article>
            ))}
            {!reflections.length ? <p className="muted">No reflections yet.</p> : null}
          </div>
        </Card>
      </section>

      <RelapseModal
        open={relapseOpen}
        onClose={() => setRelapseOpen(false)}
        onSubmit={handleRelapse}
        loading={actionLoading}
      />
    </main>
  );
}

export default DashboardPage;
