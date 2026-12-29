import MessageList from "./MessageList";
import MessageInput from "./MessageInput";

export default function Chat({
  activeNoteTitle,
  hasActiveNote,
  messages,
  sending,
  onSend,
}) {
  return (
    <main className="chat">
      <header className="chat-header">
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
