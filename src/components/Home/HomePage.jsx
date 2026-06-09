import { useState, useMemo } from 'react';
import useStore from '../../store/useStore';
import CreateDialog from '../CreateDialog/CreateDialog';
import ConfirmDialog from '../ConfirmDialog/ConfirmDialog';
import './HomePage.css';

function relativeTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins}分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}天前`;
  const months = Math.floor(days / 30);
  return `${months}个月前`;
}

function WorkspaceCard({ ws, onOpen, onRename, onToggleFavorite, onDuplicate, onArchive, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="ws-card" onClick={() => onOpen(ws.id)}>
      <div className="ws-card-header">
        <span className="ws-card-name">
          {ws.favorite && <span className="ws-fav-star">⭐ </span>}
          {ws.name}
        </span>
        <button
          className="ws-card-menu-btn"
          onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
        >
          ···
        </button>
        {menuOpen && (
          <div className="ws-card-menu" onMouseLeave={() => setMenuOpen(false)}>
            <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onRename(ws.id, ws.name); }}>
              重命名
            </button>
            <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onToggleFavorite(ws.id); }}>
              {ws.favorite ? '取消收藏' : '收藏'}
            </button>
            <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDuplicate(ws.id); }}>
              复制
            </button>
            <button className="ws-menu-danger" onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onArchive(ws.id); }}>
              归档
            </button>
            <button className="ws-menu-danger" onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete(ws.id); }}>
              删除
            </button>
          </div>
        )}
      </div>
      <div className="ws-card-stats">
        <span>{ws.nodes?.length || 0} 节点</span>
        <span className="ws-stat-sep">·</span>
        <span>{ws.edges?.length || 0} 关联</span>
      </div>
      <div className="ws-card-time">
        最后编辑：{relativeTime(ws.updatedAt)}
      </div>
    </div>
  );
}

export default function HomePage() {
  const workspaces = useStore((s) => s.workspaces);
  const workspaceOrder = useStore((s) => s.workspaceOrder);
  const archived = useStore((s) => s.archived);
  const archivedOrder = useStore((s) => s.archivedOrder);
  const trash = useStore((s) => s.trash);
  const trashOrder = useStore((s) => s.trashOrder);
  const homeSearch = useStore((s) => s.homeSearch);
  const setHomeSearch = useStore((s) => s.setHomeSearch);
  const createWorkspace = useStore((s) => s.createWorkspace);
  const openWorkspace = useStore((s) => s.openWorkspace);
  const renameWorkspace = useStore((s) => s.renameWorkspace);
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const duplicateWorkspace = useStore((s) => s.duplicateWorkspace);
  const archiveWorkspace = useStore((s) => s.archiveWorkspace);
  const deleteWorkspaceDirect = useStore((s) => s.deleteWorkspaceDirect);
  const navigateTo = useStore((s) => s.navigateTo);

  const [createOpen, setCreateOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState(null);
  const [archiveConfirm, setArchiveConfirm] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Search filter
  const filtered = useMemo(() => {
    const all = workspaceOrder.map(id => workspaces[id]).filter(Boolean);
    if (!homeSearch.trim()) return all;
    const q = homeSearch.toLowerCase().trim();
    return all.filter(ws =>
      ws.name.toLowerCase().includes(q) ||
      (ws.description && ws.description.toLowerCase().includes(q)) ||
      (ws.tags && ws.tags.some(t => t.toLowerCase().includes(q)))
    );
  }, [workspaces, workspaceOrder, homeSearch]);

  // Split into favorites, recent, and remaining
  const favorites = useMemo(() => filtered.filter(ws => ws.favorite), [filtered]);
  const nonFavorites = useMemo(() => filtered.filter(ws => !ws.favorite), [filtered]);

  // Recent: last 10 non-favorites sorted by lastOpenedAt or updatedAt
  const recents = useMemo(() => {
    return nonFavorites
      .filter(ws => ws.lastOpenedAt)
      .sort((a, b) => new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime())
      .slice(0, 10);
  }, [nonFavorites]);

  const handleCreate = (name) => {
    const id = createWorkspace(name);
    setCreateOpen(false);
    openWorkspace(id);
  };

  const handleRename = (name) => {
    if (renameTarget) {
      renameWorkspace(renameTarget, name);
      setRenameTarget(null);
    }
  };

  const handleArchive = () => {
    if (archiveConfirm) {
      archiveWorkspace(archiveConfirm, null);
      setArchiveConfirm(null);
    }
  };

  const handleDelete = () => {
    if (deleteConfirm) {
      deleteWorkspaceDirect(deleteConfirm);
      setDeleteConfirm(null);
    }
  };

  const trashCount = trashOrder.length;
  const archiveCount = archivedOrder.length;

  return (
    <div className="home">
      <div className="home-inner">
        <header className="home-header">
          <h1 className="home-logo">Knowledge Canvas</h1>
          <p className="home-subtitle">知识关联画布</p>
        </header>

        <div className="home-search">
          <input
            type="text"
            placeholder="搜索知识库..."
            value={homeSearch}
            onChange={(e) => setHomeSearch(e.target.value)}
          />
          {homeSearch && (
            <button className="home-search-clear" onClick={() => setHomeSearch('')}>×</button>
          )}
        </div>

        <div className="home-actions">
          <button className="home-btn-primary" onClick={() => setCreateOpen(true)}>
            + 新建知识库
          </button>
        </div>

        {filtered.length === 0 && (
          <div className="home-empty">
            {homeSearch ? '没有匹配的知识库' : '还没有知识库，点击上方按钮创建'}
          </div>
        )}

        {favorites.length > 0 && (
          <section className="home-section">
            <h2 className="home-section-title">⭐ 收藏夹</h2>
            <div className="ws-grid">
              {favorites.map(ws => (
                <WorkspaceCard
                  key={ws.id}
                  ws={ws}
                  onOpen={openWorkspace}
                  onRename={(id, name) => setRenameTarget(id)}
                  onToggleFavorite={toggleFavorite}
                  onDuplicate={duplicateWorkspace}
                  onArchive={(id) => setArchiveConfirm(id)}
                  onDelete={(id) => setDeleteConfirm(id)}
                />
              ))}
            </div>
          </section>
        )}

        {recents.length > 0 && (
          <section className="home-section">
            <h2 className="home-section-title">最近打开</h2>
            <div className="ws-grid">
              {recents.map(ws => (
                <WorkspaceCard
                  key={ws.id}
                  ws={ws}
                  onOpen={openWorkspace}
                  onRename={(id, name) => setRenameTarget(id)}
                  onToggleFavorite={toggleFavorite}
                  onDuplicate={duplicateWorkspace}
                  onArchive={(id) => setArchiveConfirm(id)}
                  onDelete={(id) => setDeleteConfirm(id)}
                />
              ))}
            </div>
          </section>
        )}

        {nonFavorites.length > 0 && (
          <section className="home-section">
            <h2 className="home-section-title">全部知识库</h2>
            <div className="ws-grid">
              {nonFavorites.map(ws => (
                <WorkspaceCard
                  key={ws.id}
                  ws={ws}
                  onOpen={openWorkspace}
                  onRename={(id, name) => setRenameTarget(id)}
                  onToggleFavorite={toggleFavorite}
                  onDuplicate={duplicateWorkspace}
                  onArchive={(id) => setArchiveConfirm(id)}
                  onDelete={(id) => setDeleteConfirm(id)}
                />
              ))}
            </div>
          </section>
        )}

        <footer className="home-footer">
          <button className="home-footer-link" onClick={() => navigateTo('archive')}>
            📦 归档区 {archiveCount > 0 && `(${archiveCount})`}
          </button>
          <button className="home-footer-link" onClick={() => navigateTo('trash')}>
            🗑 回收站 {trashCount > 0 && `(${trashCount})`}
          </button>
        </footer>
      </div>

      {createOpen && (
        <CreateDialog
          mode="create"
          onConfirm={handleCreate}
          onCancel={() => setCreateOpen(false)}
        />
      )}

      {renameTarget && (
        <CreateDialog
          mode="rename"
          initialName={workspaces[renameTarget]?.name || ''}
          onConfirm={(name) => { renameWorkspace(renameTarget, name); setRenameTarget(null); }}
          onCancel={() => setRenameTarget(null)}
        />
      )}

      {archiveConfirm && (
        <ConfirmDialog
          title="归档知识库"
          message={`确定归档「${workspaces[archiveConfirm]?.name}」吗？归档后可随时恢复。`}
          confirmLabel="归档"
          onConfirm={handleArchive}
          onCancel={() => setArchiveConfirm(null)}
        />
      )}

      {deleteConfirm && (
        <ConfirmDialog
          title="删除知识库"
          message={`确定删除「${workspaces[deleteConfirm]?.name}」吗？将直接移入回收站，30天后自动清除。`}
          confirmLabel="删除"
          danger
          onConfirm={handleDelete}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}
    </div>
  );
}
