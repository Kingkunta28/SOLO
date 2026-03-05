const STAT_KEYS = [
  ["strength", "Strength"],
  ["intelligence", "Intelligence"],
  ["focus", "Focus"],
  ["discipline", "Discipline"],
  ["energy", "Energy"],
  ["impulse_control", "Impulse Control"],
];

function StatsGrid({ profile }) {
  return (
    <div className="stats-grid">
      {STAT_KEYS.map(([key, label]) => (
        <div key={key} className="stat-tile">
          <span className="stat-label">{label}</span>
          <span className="stat-value">{profile[key]}</span>
        </div>
      ))}
    </div>
  );
}

export default StatsGrid;
