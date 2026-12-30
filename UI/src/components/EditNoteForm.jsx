import { useState } from "react";

export default function EditNoteForm({ note, onSave, onCancel }) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);

  const canSave = title.trim().length > 0 && content.trim().length > 0;

  async function handleSave() {
    if (!canSave) return;
    await onSave(note.id, title, content);
  }

  return (
    <>
      <input
        placeholder="Title (required)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        placeholder="Note content (required)..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <div className="edit-actions">
        <button onClick={onCancel} className="btn-cancel">
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={!canSave}
          style={{
            opacity: canSave ? 1 : 0.4,
            cursor: canSave ? "pointer" : "not-allowed",
          }}
        >
          Save
        </button>
      </div>
    </>
  );
}
