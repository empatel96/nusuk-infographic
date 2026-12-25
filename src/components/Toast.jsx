import { useEffect } from 'react';

export default function Toast({ status, onDismiss }) {
  useEffect(() => {
    if (!status?.msg) return;
    const t = setTimeout(onDismiss, status.err ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [status, onDismiss]);

  if (!status?.msg) return null;
  return (
    <div className={`toast ${status.err ? 'toast--err' : 'toast--ok'}`} role="status">
      <span className="toast-icon">{status.err ? '!' : '✓'}</span>
      <span className="toast-msg">{status.msg}</span>
      <button type="button" className="toast-x" onClick={onDismiss} aria-label="Dismiss">×</button>
    </div>
  );
}
