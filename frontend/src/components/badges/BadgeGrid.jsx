import BadgeCard from "./BadgeCard";

function BadgeGrid({ badgeData }) {
  const unlocked = badgeData?.unlocked || [];
  const locked = badgeData?.locked || [];
  const badges = [...unlocked, ...locked];

  if (!badges.length) {
    return <p className="muted">No badges configured yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {badges.map((badge) => (
        <BadgeCard key={badge.id} badge={badge} />
      ))}
    </div>
  );
}

export default BadgeGrid;
