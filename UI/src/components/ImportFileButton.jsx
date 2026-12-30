import { useRef, useState } from "react";

export default function ImportFileButton({ onCreate }) {
  const inputRef = useRef(null);
  const [importing, setImporting] = useState(false);

  async function handleChange(e) {
    const files = Array.from(e.target.files || []);
    // Reset the input so selecting the same file again works
    e.target.value = "";

    if (files.length === 0) return;
    setImporting(true);

    let imported = 0;
    let failed = 0;

    for (const file of files) {
      // 1. Only .txt / .md / .markdown
      if (!/\.(txt|md|markdown)$/i.test(file.name)) {
        failed++;
        continue;
      }
      // 2. Size limit (2 MB)
      if (file.size > 2 * 1024 * 1024) {
        failed++;
        continue;
      }
      // 3. Read the text
      let content = "";
      try {
        content = await file.text();
      } catch {
        failed++;
        continue;
      }
      if (!content.trim()) {
        failed++;
        continue;
      }
      // 4. Title from filename (strip extension)
      const title = file.name.replace(/\.(txt|md|markdown)$/i, "").trim();
      if (!title) {
        failed++;
        continue;
      }
      // 5. Create the note
      try {
        await onCreate(title, content);
        imported++;
      } catch {
        failed++;
      }
    }

    setImporting(false);

    if (failed > 0) {
      window.alert(
        `Imported ${imported} file(s). ${failed} failed (invalid type, empty, or too large).`,
      );
    }
  }

  return (
    <>
      {/* Hidden file input — triggered programmatically by the button */}
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.md,.markdown,text/plain,text/markdown"
        multiple
        onChange={handleChange}
        style={{ display: "none" }}
      />
      <button
        className="import-btn"
        onClick={() => inputRef.current?.click()}
        disabled={importing}
        title="Import .txt or .md files as notes"
      >
        {importing ? "Importing..." : "📎 Import .txt / .md"}
      </button>
    </>
  );
}
