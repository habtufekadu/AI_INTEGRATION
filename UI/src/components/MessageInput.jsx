import { useState, useRef } from "react";

export default function MessageInput({ hasActiveNote, sending, onSend }) {
  const [text, setText] = useState("");
  const textareaRef = useRef(null);
  const disabled = !hasActiveNote || sending;

  // Grow the textarea with content, up to 200px
  function autosize() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }

  function handleSubmit() {
    if (disabled || !text.trim()) return;
    onSend(text);
    setText("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  function onChange(e) {
    setText(e.target.value);
    autosize();
  }

  return (
    <div className="input-row">
      <textarea
        ref={textareaRef}
        rows={1}
        placeholder={
          hasActiveNote ? "Ask about this note..." : "Create a note first"
        }
        value={text}
        onChange={onChange}
        onKeyDown={onKeyDown}
        disabled={disabled}
      />
      <button
        onClick={handleSubmit}
        disabled={disabled || !text.trim()}
        title="Send (Enter)"
        aria-label="Send"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="12" y1="19" x2="12" y2="5" />
          <polyline points="5 12 12 5 19 12" />
        </svg>
      </button>
    </div>
  );
}
