'use client';

import { useState, useTransition, type ReactNode } from 'react';

/** Saves one field; answers with why it was not saved, or nothing when it was. */
export type SaveField = (id: string, field: string, value: string) => Promise<string | undefined>;

/**
 * A text with a pencil next to it: the pencil turns it into a box to type in place, ✓ saves and ✕ (or Esc) puts the
 * old text back. Without `save` it is plain text.
 */
export function InlineEdit({
  id,
  field,
  value,
  save,
  multiline = false,
  maxLength,
  children,
}: {
  id: string;
  field: string;
  value: string;
  save?: SaveField;
  multiline?: boolean;
  maxLength?: number;
  /** How the text looks when not editing; the plain value by default. */
  children?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();

  if (!save) return <>{children ?? value}</>;

  const cancel = () => {
    setDraft(value);
    setError(undefined);
    setEditing(false);
  };
  const confirm = () =>
    startSaving(async () => {
      const problem = await save(id, field, draft);
      setError(problem);
      if (!problem) setEditing(false);
    });

  if (!editing) {
    return (
      <span className="inline-edit">
        {children ?? value}
        <button type="button" className="inline-edit-tombol" onClick={() => setEditing(true)} aria-label="Edit" title="Edit">
          ✏️
        </button>
      </span>
    );
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') cancel();
    // Enter saves a one-line field; a long text takes Cmd/Ctrl+Enter, so Enter can still start a new line
    if (event.key === 'Enter' && (!multiline || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      confirm();
    }
  };
  // the caret starts after the text, where a small fix usually goes
  const caretAtEnd = (event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const end = event.currentTarget.value.length;
    event.currentTarget.setSelectionRange(end, end);
  };
  const box = multiline ? (
    <textarea value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown} rows={3} maxLength={maxLength} autoFocus onFocus={caretAtEnd} disabled={saving} />
  ) : (
    <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown} maxLength={maxLength} autoFocus onFocus={caretAtEnd} disabled={saving} />
  );
  return (
    <span className="inline-edit sedang-edit">
      {box}
      <span className="row" style={{ gap: 6 }}>
        <button type="button" className="inline-edit-tombol simpan" onClick={confirm} disabled={saving} aria-label="Simpan" title="Simpan">
          {saving ? '…' : '✓'}
        </button>
        <button type="button" className="inline-edit-tombol batal" onClick={cancel} disabled={saving} aria-label="Batal" title="Batal">
          ✕
        </button>
        {error ? <span className="kecil peringatan">{error}</span> : null}
      </span>
    </span>
  );
}
