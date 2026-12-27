import { useState } from 'react';

export default function Tabs({
  bookings, activeId, view,
  onSelect, onAdd, onRemove, onRename, onDuplicate, onToggleCompare,
  canDuplicate,
}) {
  const [editingId, setEditingId] = useState(null);
  return (
    <div className="tabs">
      <div className="tabs-strip">
        {bookings.map((b) => {
          const active = b.id === activeId && view === 'edit';
          return (
            <div
              key={b.id}
              className={`tab ${active ? 'tab--on' : ''}`}
              onClick={() => onSelect(b.id)}
              onDoubleClick={() => setEditingId(b.id)}
              title="Double-click to rename"
            >
              {editingId === b.id ? (
                <input
                  autoFocus
                  defaultValue={b.name}
                  onBlur={(e) => { onRename(b.id, e.target.value.trim() || b.name); setEditingId(null); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.target.blur();
                    if (e.key === 'Escape') { e.target.value = b.name; e.target.blur(); }
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="tab-name">{b.name}</span>
              )}
              {bookings.length > 1 && (
                <button
                  type="button"
                  className="tab-x"
                  onClick={(e) => { e.stopPropagation(); if (confirm(`Remove "${b.name}"?`)) onRemove(b.id); }}
                  title="Remove booking"
                >×</button>
              )}
            </div>
          );
        })}
        <button type="button" className="tab-add" onClick={onAdd} title="New booking">+</button>
        {canDuplicate && (
          <button
            type="button"
            className="tab-dup"
            onClick={onDuplicate}
            title="Make a copy of the current booking"
          >
            <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 6h8v10H6zM4 4h8v2M4 4v10h2" />
            </svg>
            Duplicate
          </button>
        )}
      </div>
      <button
        type="button"
        className={`tab-compare ${view === 'compare' ? 'tab-compare--on' : ''}`}
        onClick={onToggleCompare}
        disabled={bookings.filter((b) => b.fields).length < 2}
        title="Compare bookings side by side"
      >
        {view === 'compare' ? 'Close compare' : 'Compare'}
      </button>
    </div>
  );
}
