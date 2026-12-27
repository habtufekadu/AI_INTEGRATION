/*
  api.js — every fetch call to the FastAPI backend lives here.
  Components never call fetch directly; they call these helpers.
  This means: if the API changes, you edit ONE file.
*/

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
