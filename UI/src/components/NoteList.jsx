/*
  NoteList.jsx — purely presentational.
  Shows each note as a clickable item; highlights the active one.
  No state, no fetch — just renders what it's given.
*/
export default function NoteList({ notes, activeId, onSelect }) {
  return (
    <ul className="note-list">
      {notes.map((n) => (
        <li
          key={n.id}
          className={n.id === activeId ? "active" : ""}
          onClick={() => onSelect(n.id)}
        >
          {n.title}
        </li>
      ))}
    </ul>
  );
}
