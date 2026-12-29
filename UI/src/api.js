const API = "http://localhost:8000";

export async function getNotes() {
  const r = await fetch(`${API}/notes`);
  return r.json();
}

export async function createNote(title, content) {
  const r = await fetch(`${API}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, content }),
  });
  return r.json();
}

export async function deleteNote(noteId) {
  await fetch(`${API}/notes/${noteId}`, { method: "DELETE" });
}

export async function getMessages(noteId) {
  const r = await fetch(`${API}/notes/${noteId}/messages`);
  return r.json();
}

export async function sendChat(noteId, message) {
  const r = await fetch(`${API}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note_id: noteId, message }),
  });
  return r.json();
}
