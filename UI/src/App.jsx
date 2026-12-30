import { useEffect, useState, useRef } from "react";
import "highlight.js/styles/github.css";
import "./App.css";
import {
  getNotes,
  getMessages,
  createNote as apiCreateNote,
  updateNote as apiUpdateNote,
  deleteNote as apiDeleteNote,
  sendChatStream,
} from "./api";
import Sidebar from "./components/Sidebar";
import Chat from "./components/Chat";
import ErrorBanner from "./components/ErrorBanner";

export default function App() {
  const [notes, setNotes] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editingNote, setEditingNote] = useState(null);
  const [backendError, setBackendError] = useState(null);
  const abortRef = useRef(null);

  const activeNote = notes.find((n) => n.id === activeId) || null;

  // On mount: load notes. If backend is down, show the banner.
  useEffect(() => {
    (async () => {
      try {
        const data = await getNotes();
        setNotes(data);
        if (data.length > 0) setActiveId(data[0].id);
        setBackendError(null);
      } catch (e) {
        setBackendError("Backend offline — is uvicorn running?");
      }
    })();
  }, []);

  // While offline: poll every 5s. When backend is back, clear the banner.
  useEffect(() => {
    if (!backendError) return;
    const id = setInterval(async () => {
      try {
        const data = await getNotes();
        setNotes(data);
        setBackendError(null);
        setActiveId((prev) => prev || (data.length > 0 ? data[0].id : null));
      } catch (e) {
        // still down — keep polling
      }
    }, 5000);
    return () => clearInterval(id);
  }, [backendError]);

  // Whenever activeId changes: load that note's chat history.
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    (async () => {
      try {
        const data = await getMessages(activeId);
        setMessages(data);
        setBackendError(null);
      } catch (e) {
        setBackendError("Backend offline — is uvicorn running?");
      }
    })();
  }, [activeId]);

  async function retryBackend() {
    try {
      const data = await getNotes();
      setNotes(data);
      setBackendError(null);
      setActiveId((prev) => prev || (data.length > 0 ? data[0].id : null));
      if (activeId) {
        try {
          const msgs = await getMessages(activeId);
          setMessages(msgs);
        } catch (e) {
          // ignore
        }
      }
    } catch (e) {
      // still down — leave banner
    }
  }

  async function handleCreateNote(title, content) {
    try {
      const created = await apiCreateNote(title, content);
      const data = await getNotes();
      setNotes(data);
      setActiveId(created.id);
      setBackendError(null);
    } catch (e) {
      setBackendError("Backend offline — is uvicorn running?");
    }
  }

  async function handleDeleteNote(noteId) {
    try {
      await apiDeleteNote(noteId);
      const data = await getNotes();
      setNotes(data);
      if (noteId === activeId) {
        setActiveId(data.length > 0 ? data[0].id : null);
      }
      setBackendError(null);
    } catch (e) {
      setBackendError("Backend offline — is uvicorn running?");
    }
  }

  function handleStartEdit(note) {
    setEditingNote(note);
  }

  function handleCancelEdit() {
    setEditingNote(null);
  }

  async function handleSaveEdit(noteId, title, content) {
    try {
      await apiUpdateNote(noteId, title, content);
      const data = await getNotes();
      setNotes(data);
      setEditingNote(null);
      setBackendError(null);
    } catch (e) {
      setBackendError("Backend offline — is uvicorn running?");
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

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await sendChatStream(activeId, text, {
        signal: controller.signal,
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
        },
        onNetworkError: () => {
          setBackendError("Backend offline — is uvicorn running?");
          setMessages((m) => {
            const copy = [...m];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = {
              ...last,
              content: "Backend offline. Start the server and try again.",
              provider: "error",
            };
            return copy;
          });
        },
        onDone: () => {
          setSending(false);
          abortRef.current = null;
          // Remove the empty placeholder if nothing was generated
          setMessages((m) => {
            const last = m[m.length - 1];
            if (last && last.role === "assistant" && !last.content) {
              return m.slice(0, -1);
            }
            return m;
          });
        },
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
      abortRef.current = null;
    }
  }

  function handleStop() {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  }

  return (
    <div className="layout">
      <Sidebar
        open={sidebarOpen}
        notes={notes}
        activeId={activeId}
        editingNote={editingNote}
        onSelectNote={setActiveId}
        onCreateNote={handleCreateNote}
        onDeleteNote={handleDeleteNote}
        onStartEdit={handleStartEdit}
        onCancelEdit={handleCancelEdit}
        onSaveEdit={handleSaveEdit}
      />
      <Chat
        activeNoteTitle={activeNote?.title || ""}
        hasActiveNote={activeId !== null}
        messages={messages}
        sending={sending}
        onSend={handleSend}
        onStop={handleStop}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
      />
      {backendError && (
        <ErrorBanner message={backendError} onRetry={retryBackend} />
      )}
    </div>
  );
}
