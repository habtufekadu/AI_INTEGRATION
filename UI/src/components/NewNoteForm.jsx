import { useState } from "react";

export default function NewNoteForm({ onCreate }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const canCreate = title.trim().length > 0 && content.trim().length > 0;

  async function handleCreate() {
    if (!canCreate) return;
    await onCreate(title, content);
    setTitle("");
    setContent("");
  }

  return (
    <>
      <input
        placeholder="Title (required)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        placeholder="Paste note content here (required)..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <button
        onClick={handleCreate}
        disabled={!canCreate}
        style={{
          opacity: canCreate ? 1 : 0.4,
          cursor: canCreate ? "pointer" : "not-allowed",
        }}
      >
        Create
      </button>
    </>
  );
}
