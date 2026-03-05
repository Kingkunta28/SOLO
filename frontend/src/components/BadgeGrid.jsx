function BadgeGrid({ badges }) {
  return (
    <div className="badge-grid">
      {badges.map((badge) => (
        <div key={badge.name} className={`badge-item ${badge.unlocked ? "unlocked" : "locked"}`}>
          <h4>{badge.name}</h4>
          <p>{badge.unlocked ? "Unlocked" : "Locked"}</p>
        </div>
      ))}
    </div>
  );
}

export default BadgeGrid;
