/*
  Sidebar.jsx — left panel. Composes NoteList + NewNoteForm.
  It has no state of its own — it just forwards props down.
*/
import NoteList from "./NoteList";
import NewNoteForm from "./NewNoteForm";

export default function Sidebar({
  notes,
  activeId,
  onSelectNote,
  onCreateNote,
}) {
  return (
    <aside className="sidebar">
      <h2>Notes</h2>
      <NoteList notes={notes} activeId={activeId} onSelect={onSelectNote} />
      <hr />
      <h3>New note</h3>
      <NewNoteForm onCreate={onCreateNote} />
    </aside>
  );
}
