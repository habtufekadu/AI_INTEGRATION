import { useEffect, useState } from "react";
import "./App.css";
import "highlight.js/styles/github.css";

import {
  getNotes,
  getMessages,
  createNote as apiCreateNote,
  deleteNote as apiDeleteNote,
  sendChatStream,
} from "./api";
import Sidebar from "./components/Sidebar";
import Chat from "./components/Chat";

export default function App() {
  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Derived: the currently selected note object (for its title in the header)
  const activeNote = notes.find((n) => n.id === activeId) || null;

  useEffect(() => {
    (async () => {
      const data = await getNotes();
      setNotes(data);
      if (data.length > 0) setActiveId(data[0].id);
    })();
  }, []);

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

  async function handleCreateNote(title, content) {
    const created = await apiCreateNote(title, content);
    const data = await getNotes();
    setNotes(data);
    setActiveId(created.id);
  }

  async function handleDeleteNote(noteId) {
    await apiDeleteNote(noteId);
    const data = await getNotes();
    setNotes(data);
    // If the deleted note was the active one, pick another (or none)
    if (noteId === activeId) {
      setActiveId(data.length > 0 ? data[0].id : null);
    }
  }

  async function handleSend(text) {
    if (!text.trim() || !activeId || sending) return;

    setSending(true);

    // 1) user message
    setMessages((m) => [...m, { role: "user", content: text, provider: null }]);

    // 2) empty assistant placeholder — tokens will fill it
    setMessages((m) => [
      ...m,
      { role: "assistant", content: "", provider: null },
    ]);

    try {
      await sendChatStream(activeId, text, {
        onToken: (token) => {
          setMessages((m) => {
            const copy = [...m];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = { ...last, content: last.content + token };
            return copy;
          });
        },
        onProvider: (provider) => {
          setMessages((m) => {
            const copy = [...m];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = { ...last, provider };
            return copy;
          });
        },
        onError: (errMsg) => {
          setMessages((m) => {
            const copy = [...m];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = {
              ...last,
              content: errMsg,
              provider: "error",
            };
            return copy;
          });
          setSending(false);
        },
        onDone: () => setSending(false),
      });
    } catch (e) {
      setMessages((m) => {
        const copy = [...m];
        const last = copy[copy.length - 1];
        copy[copy.length - 1] = {
          ...last,
          content: "Error: " + e.message,
          provider: "error",
        };
        return copy;
      });
      setSending(false);
    }
  }

  return (
    <div className="layout">
      <Sidebar
        open={sidebarOpen}
        notes={notes}
        activeId={activeId}
        onSelectNote={setActiveId}
        onCreateNote={handleCreateNote}
        onDeleteNote={handleDeleteNote}
      />
      <Chat
        activeNoteTitle={activeNote?.title || ""}
        hasActiveNote={activeId !== null}
        messages={messages}
        sending={sending}
        onSend={handleSend}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
      />
    </div>
  );
}
