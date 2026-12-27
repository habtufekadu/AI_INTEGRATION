/*
  MessageInput.jsx — the "ask about this note" row.
  Owns the text being typed (local state). When the user submits,
  it calls onSend(text) and clears itself.
  `disabled` covers two cases: no note selected, or a reply is in flight.
*/
import { useState } from "react";

export default function MessageInput({ hasActiveNote, sending, onSend }) {
  const [text, setText] = useState("");
  const disabled = !hasActiveNote || sending;

  function handleSubmit() {
    if (disabled || !text.trim()) return;
    onSend(text);
    setText("");
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  return (
    <div className="input-row">
      <input
        placeholder={
          hasActiveNote ? "Ask about this note..." : "Create a note first"
        }
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        disabled={disabled}
      />
      <button onClick={handleSubmit} disabled={disabled || !text.trim()}>
        {sending ? "..." : "Send"}
      </button>
    </div>
  );
}
