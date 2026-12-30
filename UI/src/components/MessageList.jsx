import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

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
          <div className="msg-body">
            {/* Assistant: render markdown. User: plain text (safer). */}
            {m.role === "assistant" ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
              >
                {m.content}
              </ReactMarkdown>
            ) : (
              m.content
            )}
          </div>
          {m.provider && m.provider !== "error" && (
            <div className="provider">via {m.provider}</div>
          )}
        </div>
      ))}

      {/* Typing dots — unchanged from before */}
      {sending &&
        messages.length > 0 &&
        messages[messages.length - 1].role === "assistant" &&
        messages[messages.length - 1].content === "" && (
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
