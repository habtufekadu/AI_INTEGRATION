export default function NoteList({
  notes,
  activeId,
  onSelect,
  onDelete,
  onEdit,
}) {
  return (
    <ul className="note-list">
      {notes.map((n) => (
        <li
          key={n.id}
          className={n.id === activeId ? "active" : ""}
          onClick={() => onSelect(n.id)}
        >
          <span className="note-title">{n.title}</span>

          <span className="note-actions">
            {/* Edit button — pencil icon, indigo on hover */}
            <button
              className="note-edit"
              title="Edit note"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(n);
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
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>

            {/* Delete button — trash icon, red on hover */}
            <button
              className="note-delete"
              title="Delete note"
              onClick={(e) => {
                e.stopPropagation();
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
          </span>
        </li>
      ))}
    </ul>
  );
}
