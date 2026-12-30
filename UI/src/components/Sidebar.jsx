import NoteList from "./NoteList";
import NewNoteForm from "./NewNoteForm";

export default function Sidebar({
  open,
  notes,
  activeId,
  onSelectNote,
  onCreateNote,
  onDeleteNote,
}) {
  return (
    <aside className={`sidebar ${open ? "" : "closed"}`}>
      <h2>Notes</h2>
      <NoteList
        notes={notes}
        activeId={activeId}
        onSelect={onSelectNote}
        onDelete={onDeleteNote}
      />
      <hr />
      <h3>New note</h3>
      <NewNoteForm onCreate={onCreateNote} />
    </aside>
  );
}
