import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function CreateDialog({ mode, initialName, onConfirm, onCancel }) {
  const [name, setName] = useState(initialName || '');
  const inputRef = useRef(null);

  useEffect(() => {
    setName(initialName || '');
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [initialName]);

  if (!mode) return null;

  const title = mode === 'create' ? '新建知识库' : '重命名知识库';

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && name.trim()) {
      onConfirm(name.trim());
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
            <span>名称</span>
            <input
              ref={inputRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入知识库名称..."
            />
          </label>
        </div>
        <div className="dialog-footer">
          <button className="dialog-btn dialog-btn-cancel" onClick={onCancel}>
            取消
          </button>
          <button
            className="dialog-btn dialog-btn-save"
            onClick={() => name.trim() && onConfirm(name.trim())}
            disabled={!name.trim()}
          >
            确定
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
