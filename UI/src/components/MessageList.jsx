import { useEffect, useRef } from "react";

export default function MessageList({ messages, sending }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  return (
    <div className="messages">
      {messages.length === 0 && !sending && (
        <p className="empty">No messages yet. Ask something about this note.</p>
      )}
      {messages.map((m, i) => (
        <div key={i} className={`msg ${m.role}`}>
          <div className="msg-body">{m.content}</div>
          {m.provider && m.provider !== "error" && (
            <div className="provider">via {m.provider}</div>
          )}
        </div>
      ))}

      {/* Animated "AI is typing" dots, shown while the request is in flight */}
      {sending && (
        <div className="msg assistant typing">
          <div className="typing-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
