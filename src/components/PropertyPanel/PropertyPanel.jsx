import { useCallback, useEffect, useRef, useState } from 'react';
import useStore from '../../store/useStore';
import './PropertyPanel.css';

export default function PropertyPanel() {
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const selectedEdgeId = useStore((s) => s.selectedEdgeId);
  const updateNode = useStore((s) => s.updateNode);
  const updateEdge = useStore((s) => s.updateEdge);
  const clearSelection = useStore((s) => s.clearSelection);

  const [nodeTitle, setNodeTitle] = useState('');
  const [nodeContent, setNodeContent] = useState('');
  const [edgeReason, setEdgeReason] = useState('');

  const nodeSaveTimer = useRef(null);
  const edgeSaveTimer = useRef(null);

  // Load data when selectedNodeId changes
  useEffect(() => {
    if (selectedNodeId) {
      const n = nodes.find((n) => n.id === selectedNodeId);
      if (n) {
        setNodeTitle(n.data.title);
        setNodeContent(n.data.content || '');
      }
    }
  }, [selectedNodeId]); // Deliberately depends only on selection change

  useEffect(() => {
    if (selectedEdgeId) {
      const e = edges.find((e) => e.id === selectedEdgeId);
      if (e) {
        setEdgeReason(e.data.reason || '');
      }
    }
  }, [selectedEdgeId]);

  // Debounced save on every change
  const debouncedNodeSave = useCallback(() => {
    clearTimeout(nodeSaveTimer.current);
    nodeSaveTimer.current = setTimeout(() => {
      const id = useStore.getState().selectedNodeId;
      if (!id) return;
      const n = useStore.getState().nodes.find((n) => n.id === id);
      if (!n) return;
      const title = n.data.title;
      const content = n.data.content || '';
      // Only save if actually different
      if (nodeTitle.trim() && (nodeTitle.trim() !== title || nodeContent !== content)) {
        updateNode(id, { title: nodeTitle.trim(), content: nodeContent });
      }
    }, 400);
  }, [nodeTitle, nodeContent, updateNode]);

  const debouncedEdgeSave = useCallback(() => {
    clearTimeout(edgeSaveTimer.current);
    edgeSaveTimer.current = setTimeout(() => {
      const id = useStore.getState().selectedEdgeId;
      if (!id) return;
      const e = useStore.getState().edges.find((e) => e.id === id);
      if (!e) return;
      if (edgeReason !== (e.data.reason || '')) {
        updateEdge(id, { reason: edgeReason });
      }
    }, 400);
  }, [edgeReason, updateEdge]);

  const handleDeleteNode = useCallback(() => {
    const id = useStore.getState().selectedNodeId;
    if (id) {
      useStore.getState().deleteNode(id);
    }
  }, []);

  const handleDeleteEdge = useCallback(() => {
    const id = useStore.getState().selectedEdgeId;
    if (id) {
      useStore.getState().deleteEdge(id);
    }
  }, []);

  const handleClose = useCallback(() => {
    clearTimeout(nodeSaveTimer.current);
    clearTimeout(edgeSaveTimer.current);
    // Force save before closing
    const nodeId = useStore.getState().selectedNodeId;
    if (nodeId && nodeTitle.trim()) {
      useStore.getState().updateNode(nodeId, { title: nodeTitle.trim(), content: nodeContent });
    }
    const edgeId = useStore.getState().selectedEdgeId;
    if (edgeId) {
      useStore.getState().updateEdge(edgeId, { reason: edgeReason });
    }
    clearSelection();
  }, [nodeTitle, nodeContent, edgeReason, clearSelection]);

  if (!selectedNodeId && !selectedEdgeId) {
    return (
      <div className="panel">
        <div className="panel-empty">未选择对象</div>
      </div>
    );
  }

  const node = selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) : null;
  const edge = selectedEdgeId ? edges.find((e) => e.id === selectedEdgeId) : null;

  if (node) {
    return (
      <div className="panel">
        <div className="panel-header">
          <span className="panel-label">知识点</span>
          <button className="panel-close" onClick={handleClose}>×</button>
        </div>
        <div className="panel-body">
          <label className="panel-field">
            <span>标题</span>
            <input
              type="text"
              value={nodeTitle}
              onChange={(e) => { setNodeTitle(e.target.value); debouncedNodeSave(); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  clearTimeout(nodeSaveTimer.current);
                  const id = useStore.getState().selectedNodeId;
                  if (id && nodeTitle.trim()) {
                    updateNode(id, { title: nodeTitle.trim(), content: nodeContent });
                  }
                }
              }}
            />
          </label>
          <label className="panel-field">
            <span>内容</span>
            <textarea
              value={nodeContent}
              onChange={(e) => { setNodeContent(e.target.value); debouncedNodeSave(); }}
              rows={4}
              placeholder="添加说明..."
            />
          </label>
          <div className="panel-meta">
            <span>创建：{new Date(node.createdAt).toLocaleString('zh-CN')}</span>
            <span>修改：{new Date(node.updatedAt).toLocaleString('zh-CN')}</span>
          </div>
          <div className="panel-actions">
            <button className="panel-btn panel-btn-danger" onClick={handleDeleteNode}>
              删除节点
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (edge) {
    const sourceNode = nodes.find((n) => n.id === edge.source);
    const targetNode = nodes.find((n) => n.id === edge.target);
    return (
      <div className="panel">
        <div className="panel-header">
          <span className="panel-label">连接信息</span>
          <button className="panel-close" onClick={handleClose}>×</button>
        </div>
        <div className="panel-body">
          <div className="panel-field-readonly">
            <span>起点</span>
            <span className="panel-value">{sourceNode?.data.title || '未知节点'}</span>
          </div>
          <div className="panel-field-readonly">
            <span>终点</span>
            <span className="panel-value">{targetNode?.data.title || '未知节点'}</span>
          </div>
          <label className="panel-field">
            <span>关联理由</span>
            <textarea
              value={edgeReason}
              onChange={(e) => { setEdgeReason(e.target.value); debouncedEdgeSave(); }}
              rows={4}
              placeholder="输入关联理由（支持多行）..."
            />
          </label>
          <div className="panel-meta">
            <span>创建：{new Date(edge.createdAt).toLocaleString('zh-CN')}</span>
            <span>修改：{new Date(edge.updatedAt).toLocaleString('zh-CN')}</span>
          </div>
          <div className="panel-actions">
            <button className="panel-btn panel-btn-danger" onClick={handleDeleteEdge}>
              删除连接
            </button>
          </div>
        </div>
      </div>
    );
  }
}
