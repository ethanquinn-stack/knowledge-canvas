import { createPortal } from 'react-dom';

export default function ConfirmDialog({ title, message, confirmLabel, danger, onConfirm, onCancel }) {
  if (!title) return null;

  return createPortal(
    <div className="dialog-overlay" onMouseDown={onCancel}>
      <div className="dialog" onMouseDown={(e) => e.stopPropagation()}>
        <div className="dialog-header">{title}</div>
        <div className="dialog-body">
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{message}</p>
        </div>
        <div className="dialog-footer">
          <button className="dialog-btn dialog-btn-cancel" onClick={onCancel}>
            取消
          </button>
          <button
            className="dialog-btn"
            onClick={onConfirm}
            style={{
              background: danger ? 'var(--danger)' : 'var(--accent)',
              color: '#fff',
              border: danger ? '1px solid var(--danger)' : '1px solid var(--accent)',
              padding: '6px 20px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '13px',
            }}
          >
            {confirmLabel || '确定'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
