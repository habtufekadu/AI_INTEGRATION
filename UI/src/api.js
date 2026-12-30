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

export async function updateNote(noteId, title, content) {
  const r = await fetch(`${API}/notes/${noteId}`, {
    method: "PUT",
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
  { onToken, onProvider, onDone, onError, onNetworkError, signal } = {},
) {
  let res;
  try {
    res = await fetch(`${API}/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note_id: noteId, message }),
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") {
      onDone();
      return;
    }
    // fetch() itself threw → backend is unreachable.
    if (onNetworkError) onNetworkError(err.message || "Network error");
    onDone();
    return;
  }

  // Non-2xx response → backend returned an error (500 etc.)
  if (!res.ok) {
    if (onNetworkError) onNetworkError(`Server error ${res.status}`);
    onDone();
    return;
  }

  if (!res.body) {
    if (onNetworkError) onNetworkError("No response body");
    onDone();
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    let result;
    try {
      result = await reader.read();
    } catch (err) {
      if (err.name === "AbortError") {
        onDone();
        return;
      }
      if (onNetworkError) onNetworkError(err.message || "Stream error");
      onDone();
      return;
    }

    if (result.done) break;

    buffer += decoder.decode(result.value, { stream: true });

    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";

    for (const part of parts) {
      if (!part.startsWith("data:")) continue;
      const data = part.slice(5).trim();

      if (data === "[DONE]") {
        onDone();
        return;
      }

      try {
        const parsed = JSON.parse(data);
        if (parsed.token) onToken(parsed.token);
        if (parsed.provider) onProvider(parsed.provider);
        if (parsed.error) onError(parsed.error);
      } catch {
        // ignore malformed chunk
      }
    }
  }

  onDone();
}
