import { useCallback, useState, useRef, useEffect } from 'react';
import { Handle, Position } from '@xyflow/react';
import useStore from '../../store/useStore';
import './KnowledgeNode.css';

const sourceHandleStyle = {
  background: '#3b82f6',
  width: 10,
  height: 10,
  border: '2px solid #fff',
};

const targetHandleStyle = {
  background: '#22c55e',
  width: 10,
  height: 10,
  border: '2px solid #fff',
};

export default function KnowledgeNode({ id, data, selected }) {
  const inputRef = useRef(null);
  const editingNodeId = useStore((s) => s.editingNodeId);
  const setEditingNodeId = useStore((s) => s.setEditingNodeId);
  const updateNode = useStore((s) => s.updateNode);
  const openContextMenu = useStore((s) => s.openContextMenu);
  const selectNode = useStore((s) => s.selectNode);

  const editing = editingNodeId === id;
  const [editTitle, setEditTitle] = useState(data.title);

  useEffect(() => {
    if (editing) {
      setEditTitle(data.title);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 0);
    }
  }, [editing, data.title]);

  const handleSubmit = useCallback(() => {
    setEditingNodeId(null);
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== data.title) {
      updateNode(id, { title: trimmed });
    }
  }, [editTitle, data.title, id, updateNode, setEditingNodeId]);

  const handleContextMenu = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      selectNode(id);
      openContextMenu(e.clientX, e.clientY, id);
    },
    [id, openContextMenu, selectNode]
  );

  return (
    <div
      className={`knowledge-node ${selected ? 'selected' : ''}`}
      onContextMenu={handleContextMenu}
      data-nodeid={id}
    >
      {/* Outgoing (source) handles — bottom & right */}
      <Handle type="source" position={Position.Bottom} id="bottom-s" style={sourceHandleStyle} />
      <Handle type="source" position={Position.Right}  id="right-s"  style={sourceHandleStyle} />
      {/* Incoming (target) handles — top & left */}
      <Handle type="target" position={Position.Top}   id="top-t"   style={targetHandleStyle} />
      <Handle type="target" position={Position.Left}  id="left-t"  style={targetHandleStyle} />

      <div className="node-body">
        {editing ? (
          <input
            ref={inputRef}
            className="node-title-input"
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit();
              if (e.key === 'Escape') setEditingNodeId(null);
            }}
            maxLength={60}
          />
        ) : (
          <span className="node-title">{data.title || '未命名'}</span>
        )}
      </div>
    </div>
  );
}
