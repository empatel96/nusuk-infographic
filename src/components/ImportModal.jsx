import { useEffect, useRef } from 'react';

export default function ImportModal({ open, count, existingCount, onChoose, onCancel }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const plural = (n) => (n === 1 ? '' : 's');

  return (
    <dialog
      ref={ref}
      className="import-dialog"
      onClose={onCancel}
      onClick={(e) => {
        if (e.target === ref.current) onCancel();
      }}
    >
      <div className="import-body">
        <div className="import-head">
          <h2>Import Data</h2>
          <button
            type="button"
            className="import-close"
            onClick={onCancel}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <p className="import-text">
          This file has <b>{count} booking{plural(count)}</b>.
          You already have <b>{existingCount} booking{plural(existingCount)}</b> here.
        </p>
        <p className="import-text">What should I do?</p>

        <div className="import-actions">
          <button type="button" className="import-btn import-btn--primary" onClick={() => onChoose('merge')}>
            <b>Add to my bookings</b>
            <span>Keep what I have and add the new ones</span>
          </button>
          <button type="button" className="import-btn import-btn--danger" onClick={() => onChoose('replace')}>
            <b>Replace everything</b>
            <span>Delete my {existingCount} booking{plural(existingCount)} and use the file instead</span>
          </button>
          <button type="button" className="import-btn import-btn--ghost" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </dialog>
  );
}
