import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import useStore from '../../store/useStore';
import './ConnectionDialog.css';

export default function ConnectionDialog() {
  const dialog = useStore((s) => s.connectionDialog);
  const addEdge = useStore((s) => s.addEdge);
  const closeConnectionDialog = useStore((s) => s.closeConnectionDialog);
  const nodes = useStore((s) => s.nodes);

  const [reason, setReason] = useState('');
  const textareaRef = useRef(null);

  const sourceNode = dialog ? nodes.find((n) => n.id === dialog.sourceId) : null;
  const targetNode = dialog ? nodes.find((n) => n.id === dialog.targetId) : null;

  useEffect(() => {
    if (dialog) {
      setReason('');
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [dialog]);

  if (!dialog) return null;

  const handleSave = () => {
    addEdge(
      dialog.sourceId,
      dialog.targetId,
      reason.trim(),
      dialog.sourceHandle,
      dialog.targetHandle
    );
  };

  const handleCancel = () => {
    closeConnectionDialog();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSave();
    }
    if (e.key === 'Escape') {
      handleCancel();
    }
  };

  return createPortal(
    <div className="dialog-overlay" onMouseDown={handleCancel}>
      <div className="dialog" onMouseDown={(e) => e.stopPropagation()}>
        <div className="dialog-header">创建关联</div>
        <div className="dialog-body">
          <div className="dialog-nodes">
            <span className="dialog-node">{sourceNode?.data.title || '起点'}</span>
            <span className="dialog-arrow">→</span>
            <span className="dialog-node">{targetNode?.data.title || '终点'}</span>
          </div>
          <label className="dialog-field">
            <span>关联理由</span>
            <textarea
              ref={textareaRef}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={4}
              placeholder="描述这两个知识点之间的关联..."
            />
          </label>
        </div>
        <div className="dialog-footer">
          <button className="dialog-btn dialog-btn-cancel" onClick={handleCancel}>
            取消
          </button>
          <button
            className="dialog-btn dialog-btn-save"
            onClick={handleSave}
            disabled={!reason.trim()}
          >
            保存
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
