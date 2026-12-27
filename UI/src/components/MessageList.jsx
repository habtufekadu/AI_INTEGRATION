/*
  MessageList.jsx — renders all message bubbles and auto-scrolls
  to the bottom whenever messages change.
  The scroll ref lives HERE because scrolling is a concern of this
  component, not of its parent.
*/
import { useEffect, useRef } from "react";

export default function MessageList({ messages }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="messages">
      {messages.length === 0 && (
        <p className="empty">No messages yet. Ask something about this note.</p>
      )}
      {messages.map((m, i) => (
        <div key={i} className={`msg ${m.role}`}>
          <div>{m.content}</div>
          {m.provider && <div className="provider">via {m.provider}</div>}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
