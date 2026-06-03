import { useCallback } from 'react';
import { createPortal } from 'react-dom';
import useStore from '../../store/useStore';
import './ContextMenu.css';

export default function ContextMenu() {
  const menu = useStore((s) => s.contextMenu);
  const closeContextMenu = useStore((s) => s.closeContextMenu);
  const deleteNode = useStore((s) => s.deleteNode);
  const duplicateNode = useStore((s) => s.duplicateNode);
  const selectNode = useStore((s) => s.selectNode);

  const handleEdit = useCallback(() => {
    if (menu) {
      selectNode(menu.nodeId);
      closeContextMenu();
    }
  }, [menu, selectNode, closeContextMenu]);

  const handleCreateConnection = useCallback(() => {
    if (menu) {
      selectNode(menu.nodeId);
      closeContextMenu();
    }
  }, [menu, selectNode, closeContextMenu]);

  const handleDuplicate = useCallback(() => {
    if (menu) {
      duplicateNode(menu.nodeId);
      closeContextMenu();
    }
  }, [menu, duplicateNode, closeContextMenu]);

  const handleDelete = useCallback(() => {
    if (menu) {
      const nodeId = menu.nodeId;
      closeContextMenu();
      deleteNode(nodeId);
    }
  }, [menu, deleteNode, closeContextMenu]);

  if (!menu) return null;

  return createPortal(
    <div className="cm-overlay" onMouseDown={closeContextMenu}>
      <div
        className="cm-menu"
        style={{ left: menu.x, top: menu.y }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button className="cm-item" onClick={handleEdit}>
          编辑节点
        </button>
        <button className="cm-item" onClick={handleCreateConnection}>
          创建连接
        </button>
        <button className="cm-item" onClick={handleDuplicate}>
          复制节点
        </button>
        <div className="cm-divider" />
        <button className="cm-item cm-item-danger" onClick={handleDelete}>
          删除节点
        </button>
      </div>
    </div>,
    document.body
  );
}
