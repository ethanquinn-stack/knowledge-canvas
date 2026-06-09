import { useState } from 'react';
import useStore from '../../store/useStore';
import ConfirmDialog from '../ConfirmDialog/ConfirmDialog';
import './ArchivePage.css';

function relativeTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days < 1) return '今天';
  if (days < 30) return `${days}天前`;
  const months = Math.floor(days / 30);
  return `${months}个月前`;
}

export default function ArchivePage() {
  const archived = useStore((s) => s.archived);
  const archivedOrder = useStore((s) => s.archivedOrder);
  const restoreArchived = useStore((s) => s.restoreArchived);
  const deleteArchived = useStore((s) => s.deleteArchived);
  const navigateTo = useStore((s) => s.navigateTo);

  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const entries = archivedOrder.map(id => archived[id]).filter(Boolean);

  return (
    <div className="sub-page">
      <div className="sub-page-inner">
        <header className="sub-page-header">
          <button className="sub-back-btn" onClick={() => navigateTo('home')}>← 返回</button>
          <h1>📦 归档区</h1>
          <p className="sub-page-desc">暂时不用的知识库，可随时恢复</p>
        </header>

        {entries.length === 0 && (
          <div className="sub-page-empty">归档区是空的</div>
        )}

        <div className="ws-grid">
          {entries.map(ws => (
            <div key={ws.id} className="ws-card ws-card-archived">
              <div className="ws-card-header">
                <span className="ws-card-name">{ws.name}</span>
              </div>
              <div className="ws-card-stats">
                <span>{ws.nodes?.length || 0} 节点</span>
                <span className="ws-stat-sep">·</span>
                <span>{ws.edges?.length || 0} 关联</span>
              </div>
              {ws.archiveReason && (
                <div className="archived-reason">原因：{ws.archiveReason}</div>
              )}
              <div className="ws-card-time">归档于 {relativeTime(ws.archivedAt)}</div>
              <div className="ws-card-actions">
                <button onClick={() => restoreArchived(ws.id)}>恢复</button>
                <button className="ws-action-danger" onClick={() => setDeleteConfirm(ws.id)}>删除</button>
              </div>
            </div>
          ))}
        </div>

        {deleteConfirm && (
          <ConfirmDialog
            title="删除知识库"
            message={`确定删除「${archived[deleteConfirm]?.name}」吗？将移入回收站，30天后自动清除。`}
            confirmLabel="删除"
            danger
            onConfirm={() => { deleteArchived(deleteConfirm, ''); setDeleteConfirm(null); }}
            onCancel={() => setDeleteConfirm(null)}
          />
        )}
      </div>
    </div>
  );
}
