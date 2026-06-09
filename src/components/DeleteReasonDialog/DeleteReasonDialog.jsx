import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function DeleteReasonDialog({ title, onConfirm, onCancel }) {
  const [reason, setReason] = useState('');
  const textareaRef = useRef(null);

  useEffect(() => {
    setReason('');
    setTimeout(() => textareaRef.current?.focus(), 50);
  }, [title]);

  if (!title) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && e.ctrlKey && reason.trim()) {
      onConfirm(reason.trim());
    }
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  return createPortal(
    <div className="dialog-overlay" onMouseDown={onCancel}>
      <div className="dialog" onMouseDown={(e) => e.stopPropagation()}>
        <div className="dialog-header">{title}</div>
        <div className="dialog-body">
          <label className="dialog-field">
            <span>删除原因</span>
            <textarea
              ref={textareaRef}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={3}
              placeholder="描述删除原因..."
            />
          </label>
        </div>
        <div className="dialog-footer">
          <button className="dialog-btn dialog-btn-cancel" onClick={onCancel}>
            取消
          </button>
          <button
            className="dialog-btn"
            onClick={() => reason.trim() && onConfirm(reason.trim())}
            disabled={!reason.trim()}
            style={{
              background: 'var(--danger)',
              color: '#fff',
              border: '1px solid var(--danger)',
              padding: '6px 20px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '13px',
            }}
          >
            删除
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
