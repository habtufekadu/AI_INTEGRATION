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
export async function sendChatStream(
  noteId,
  message,
  { onToken, onProvider, onDone, onError },
) {
  const res = await fetch(`${API}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note_id: noteId, message }),
  });

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";

    for (const part of parts) {
      if (!part.startsWith("data:")) continue;
      const data = part.slice(5).trim();

      if (data === "[DONE]") {
        onDone();
        return;
      }

      const parsed = JSON.parse(data);
      if (parsed.token) onToken(parsed.token);
      if (parsed.provider) onProvider(parsed.provider);
      if (parsed.error) onError(parsed.error);
    }
  }

  onDone();
}
