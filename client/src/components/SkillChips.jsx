import { useState } from 'react';

// Renders editable tag chips so the user can add or remove extracted skills and interests
export default function SkillChips({
  id,
  label,
  hint,
  items,
  onChange,
  placeholder = 'Add an item and press Enter',
}) {
  const [draftValue, setDraftValue] = useState('');

  // Appends a trimmed, non-duplicate chip when the user presses Add or Enter
  function handleAdd() {
    const clean = draftValue.trim();
    if (!clean) return;
    const exists = items.some((item) => item.toLowerCase() === clean.toLowerCase());
    if (!exists) {
      onChange([...items, clean]);
    }
    setDraftValue('');
  }

  // Handles Enter key cleanly without submitting the parent profile form or breaking IME
  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleAdd();
    }
  }

  // Removes one chip at the specified index
  function handleRemove(indexToRemove) {
    onChange(items.filter((_, idx) => idx !== indexToRemove));
  }

  const hintId = `${id}-hint`;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && (
        <span id={hintId} className="hint">
          {hint}
        </span>
      )}

      <div className="chip-input-row">
        <input
          id={id}
          type="text"
          value={draftValue}
          onChange={(e) => setDraftValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-describedby={hint ? hintId : undefined}
        />
        <button type="button" className="btn btn-secondary" onClick={handleAdd}>
          Add
        </button>
      </div>

      {items.length > 0 ? (
        <ul className="chip-list" aria-label={label}>
          {items.map((item, idx) => (
            <li key={`${item}-${idx}`} className="chip">
              <span>{item}</span>
              <button
                type="button"
                className="chip-remove"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove ${item}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-inline">No items added yet.</p>
      )}
    </div>
  );
}
