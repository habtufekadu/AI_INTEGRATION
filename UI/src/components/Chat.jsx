/*
  Chat.jsx — right panel. Composes MessageList + MessageInput.
  No state of its own — receives everything via props.
*/
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";

export default function Chat({ hasActiveNote, messages, sending, onSend }) {
  return (
    <main className="chat">
      <MessageList messages={messages} />
      <MessageInput
        hasActiveNote={hasActiveNote}
        sending={sending}
        onSend={onSend}
      />
    </main>
  );
}
