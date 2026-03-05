import { useState } from "react";

function RelapseModal({ open, onClose, onSubmit, loading }) {
  const [text, setText] = useState("");

  if (!open) {
    return null;
  }

  const submit = async (e) => {
    e.preventDefault();
    await onSubmit(text);
    setText("");
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3>Log Reflection</h3>
        <p className="muted">Describe what triggered the moment and what you will improve next.</p>
        <form onSubmit={submit}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write your reflection..."
            required
          />
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-cyan" disabled={loading}>
              {loading ? "Saving..." : "Submit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RelapseModal;
