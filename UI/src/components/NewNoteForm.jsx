/*
  NewNoteForm.jsx — the "create a note" form.
  Owns its local input state (title, content) and clears them
  after submit. The parent only cares about the final values,
  which it receives via the onCreate callback.
*/
import { useState } from "react";

export default function NewNoteForm({ onCreate }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  async function handleCreate() {
    if (!title.trim() || !content.trim()) return;
    await onCreate(title, content);
    setTitle("");
    setContent("");
  }

  return (
    <>
      <input
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        placeholder="Paste note content here..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <button onClick={handleCreate}>Create</button>
    </>
  );
}
