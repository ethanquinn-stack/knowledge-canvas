import { useState, useEffect } from 'react';
import useStore from '../../store/useStore';
import ConfirmDialog from '../ConfirmDialog/ConfirmDialog';
import '../Archive/ArchivePage.css';

function daysLeft(iso) {
  const diff = 30 * 86400000 - (Date.now() - new Date(iso).getTime());
  const days = Math.max(0, Math.ceil(diff / 86400000));
  return days;
}

function relativeTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days < 1) return '今天';
  if (days < 30) return `${days}天前`;
  const months = Math.floor(days / 30);
  return `${months}个月前`;
}

export default function TrashPage() {
  const trash = useStore((s) => s.trash);
  const trashOrder = useStore((s) => s.trashOrder);
  const restoreFromTrash = useStore((s) => s.restoreFromTrash);
  const permanentlyDelete = useStore((s) => s.permanentlyDelete);
  const emptyTrash = useStore((s) => s.emptyTrash);
  const cleanupOldTrash = useStore((s) => s.cleanupOldTrash);
  const navigateTo = useStore((s) => s.navigateTo);

  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [emptyConfirm, setEmptyConfirm] = useState(false);

  useEffect(() => {
    cleanupOldTrash();
  }, []);

  const entries = trashOrder.map(id => trash[id]).filter(Boolean);

  return (
    <div className="sub-page">
      <div className="sub-page-inner">
        <header className="sub-page-header">
          <button className="sub-back-btn" onClick={() => navigateTo('home')}>← 返回</button>
          <h1>🗑 回收站</h1>
          <p className="sub-page-desc">删除的知识库将保留 30 天，之后自动清除</p>
        </header>

        {entries.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <button className="ws-action-danger" onClick={() => setEmptyConfirm(true)}>
              清空回收站
            </button>
          </div>
        )}

        {entries.length === 0 && (
          <div className="sub-page-empty">回收站是空的</div>
        )}

        <div className="ws-grid">
          {entries.map(entry => (
            <div key={entry.id} className="ws-card ws-card-archived">
              <div className="ws-card-header">
                <span className="ws-card-name">{entry.name}</span>
              </div>
              <div className="ws-card-stats">
                <span>{entry.nodes?.length || 0} 节点</span>
                <span className="ws-stat-sep">·</span>
                <span>{entry.edges?.length || 0} 关联</span>
              </div>
              {entry.deleteReason && (
                <div className="archived-reason">原因：{entry.deleteReason}</div>
              )}
              <div className="ws-card-time">
                删除于 {relativeTime(entry.trashedAt)} · {daysLeft(entry.trashedAt)} 天后自动清除
              </div>
              <div className="ws-card-actions">
                <button onClick={() => restoreFromTrash(entry.id)}>恢复</button>
                <button className="ws-action-danger" onClick={() => setDeleteConfirm(entry.id)}>
                  永久删除
                </button>
              </div>
            </div>
          ))}
        </div>

        {deleteConfirm && (
          <ConfirmDialog
            title="永久删除"
            message={`确定永久删除「${trash[deleteConfirm]?.name}」吗？此操作不可撤销。`}
            confirmLabel="永久删除"
            danger
            onConfirm={() => { permanentlyDelete(deleteConfirm); setDeleteConfirm(null); }}
            onCancel={() => setDeleteConfirm(null)}
          />
        )}

        {emptyConfirm && (
          <ConfirmDialog
            title="清空回收站"
            message="确定清空回收站中的所有内容吗？此操作不可撤销。"
            confirmLabel="清空"
            danger
            onConfirm={() => { emptyTrash(); setEmptyConfirm(false); }}
            onCancel={() => setEmptyConfirm(false)}
          />
        )}
      </div>
    </div>
  );
}
