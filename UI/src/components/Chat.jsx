import MessageList from "./MessageList";
import MessageInput from "./MessageInput";

export default function Chat({
  activeNoteTitle,
  hasActiveNote,
  messages,
  sending,
  onSend,
  sidebarOpen,
  onToggleSidebar,
}) {
  return (
    <main className="chat">
      <header className="chat-header">
        <button
          className="sidebar-toggle"
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
        >
          {sidebarOpen ? (
            /* Sidebar is OPEN → this icon means "collapse to the left" */
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <line x1="9" y1="4" x2="9" y2="20" />
              <polyline points="16 9 13 12 16 15" />
            </svg>
          ) : (
            /* Sidebar is CLOSED → this icon means "expand to the right" */
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <line x1="9" y1="4" x2="9" y2="20" />
              <polyline points="12 9 15 12 12 15" />
            </svg>
          )}
        </button>
        <h1>{activeNoteTitle || "AskMyNotes"}</h1>
      </header>
      <MessageList messages={messages} sending={sending} />
      <MessageInput
        hasActiveNote={hasActiveNote}
        sending={sending}
        onSend={onSend}
      />
    </main>
  );
}
