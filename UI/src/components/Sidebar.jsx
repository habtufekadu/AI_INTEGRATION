import { useState } from "react";
import NoteList from "./NoteList";
import NewNoteForm from "./NewNoteForm";
import EditNoteForm from "./EditNoteForm";
import ImportFileButton from "./ImportFileButton";

export default function Sidebar({
  open,
  notes,
  activeId,
  editingNote,
  onSelectNote,
  onCreateNote,
  onDeleteNote,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
}) {
  const [search, setSearch] = useState("");

  const q = search.trim().toLowerCase();
  const filtered = q
    ? notes.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          (n.content || "").toLowerCase().includes(q),
      )
    : notes;

  return (
    <aside className={`sidebar ${open ? "" : "closed"}`}>
      {editingNote ? (
        <>
          <h2>Edit note</h2>
          <EditNoteForm
            note={editingNote}
            onSave={onSaveEdit}
            onCancel={onCancelEdit}
          />
        </>
      ) : (
        <>
          <h2>Notes</h2>

          {notes.length > 0 && (
            <div className="note-search">
              <input
                type="text"
                placeholder="Search notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  className="note-search-clear"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>
          )}

          {filtered.length === 0 && q ? (
            <p className="note-empty">No notes match "{search}"</p>
          ) : (
            <NoteList
              notes={filtered}
              activeId={activeId}
              onSelect={onSelectNote}
              onDelete={onDeleteNote}
              onEdit={onStartEdit}
            />
          )}

          <hr />
          <h3>New note</h3>
          <NewNoteForm onCreate={onCreateNote} />
          <ImportFileButton onCreate={onCreateNote} />
        </>
      )}
    </aside>
  );
}
