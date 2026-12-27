/*
  App.jsx — the top-level orchestrator.
  Responsibilities:
    - Hold the shared state (notes, activeId, messages, sending)
    - Fetch data when needed (on mount, on activeId change)
    - Pass state + callbacks down to Sidebar and Chat
  Everything visual is delegated to child components.
*/
import { useEffect, useState } from "react";
import "./App.css";
import {
  getNotes,
  getMessages,
  createNote as apiCreateNote,
  sendChat,
} from "./api";
import Sidebar from "./components/Sidebar";
import Chat from "./components/Chat";

export default function App() {
  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);

  // On mount: load notes, auto-select the first one.
  useEffect(() => {
    (async () => {
      const data = await getNotes();
      setNotes(data);
      if (data.length > 0) setActiveId(data[0].id);
    })();
  }, []);

  // Whenever activeId changes: load that note's chat history.
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    (async () => {
      const data = await getMessages(activeId);
      setMessages(data);
    })();
  }, [activeId]);

  // Called by NewNoteForm when the user submits the create form.
  async function handleCreateNote(title, content) {
    const created = await apiCreateNote(title, content);
    const data = await getNotes();
    setNotes(data);
    setActiveId(created.id);
  }

  // Called by MessageInput when the user sends a message.
  async function handleSend(text) {
    if (!text.trim() || !activeId || sending) return;

    setSending(true);

    // Optimistic UI: show the user's bubble immediately.
    setMessages((m) => [...m, { role: "user", content: text, provider: null }]);

    try {
      const data = await sendChat(activeId, text);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.reply, provider: data.provider },
      ]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: "Error: " + e.message,
          provider: "error",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="layout">
      <Sidebar
        notes={notes}
        activeId={activeId}
        onSelectNote={setActiveId}
        onCreateNote={handleCreateNote}
      />
      <Chat
        hasActiveNote={activeId !== null}
        messages={messages}
        sending={sending}
        onSend={handleSend}
      />
    </div>
  );
}
