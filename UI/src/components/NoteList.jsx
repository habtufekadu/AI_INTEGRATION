export default function NoteList({ notes, activeId, onSelect, onDelete }) {
  return (
    <ul className="note-list">
      {notes.map((n) => (
        <li
          key={n.id}
          className={n.id === activeId ? "active" : ""}
          onClick={() => onSelect(n.id)}
        >
          <span className="note-title">{n.title}</span>
          <button
            className="note-delete"
            title="Delete note"
            onClick={(e) => {
              e.stopPropagation(); // don't also select the note
              if (window.confirm(`Delete "${n.title}"?`)) onDelete(n.id);
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}
