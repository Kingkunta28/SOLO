function QuestList({ quests, onComplete, actionLoading }) {
  if (!quests.length) {
    return <p className="muted">No quests generated for today.</p>;
  }

  return (
    <div className="quest-list">
      {quests.map((quest) => (
        <article key={quest.id} className={`quest-item ${quest.completed ? "completed" : ""}`}>
          <div>
            <h4>{quest.title}</h4>
            <p>
              +{quest.xp_reward} XP | +2 {quest.stat_reward.replace("_", " ")}
            </p>
          </div>
          <button
            className="btn btn-cyan"
            disabled={quest.completed || actionLoading}
            onClick={() => onComplete(quest.id)}
          >
            {quest.completed ? "Completed" : "Complete"}
          </button>
        </article>
      ))}
    </div>
  );
}

export default QuestList;
