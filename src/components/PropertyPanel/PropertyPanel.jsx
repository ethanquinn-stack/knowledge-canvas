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
  const selectEdge = useStore((s) => s.selectEdge);
  const selectNode = useStore((s) => s.selectNode);
  const clearSelection = useStore((s) => s.clearSelection);

  const [nodeTitle, setNodeTitle] = useState('');
  const [nodeContent, setNodeContent] = useState('');
  const [edgeReason, setEdgeReason] = useState('');
  const [activeTab, setActiveTab] = useState('属性');

  const nodeSaveTimer = useRef(null);
  const edgeSaveTimer = useRef(null);

  const node = selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) : null;
  const edge = selectedEdgeId ? edges.find((e) => e.id === selectedEdgeId) : null;

  // Reset tab when node changes
  useEffect(() => {
    if (selectedNodeId) setActiveTab('属性');
  }, [selectedNodeId]);

  // Load node data
  useEffect(() => {
    if (node) {
      setNodeTitle(node.data.title);
      setNodeContent(node.data.content || '');
    }
  }, [selectedNodeId, node?.data.title, node?.data.content]);

  // Load edge data
  useEffect(() => {
    if (edge) {
      setEdgeReason(edge.data.reason || '');
    }
  }, [selectedEdgeId, edge?.data.reason]);

  const debouncedNodeSave = useCallback(() => {
    clearTimeout(nodeSaveTimer.current);
    nodeSaveTimer.current = setTimeout(() => {
      const id = useStore.getState().selectedNodeId;
      if (!id) return;
      const n = useStore.getState().nodes.find((n) => n.id === id);
      if (!n) return;
      if (nodeTitle.trim() && (nodeTitle.trim() !== n.data.title || nodeContent !== (n.data.content || ''))) {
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
    if (id) useStore.getState().deleteNode(id);
  }, []);

  const handleDeleteEdge = useCallback(() => {
    const id = useStore.getState().selectedEdgeId;
    if (id) useStore.getState().deleteEdge(id);
  }, []);

  const handleClose = useCallback(() => {
    clearTimeout(nodeSaveTimer.current);
    clearTimeout(edgeSaveTimer.current);
    const nodeId = useStore.getState().selectedNodeId;
    if (nodeId && nodeTitle.trim()) {
      updateNode(nodeId, { title: nodeTitle.trim(), content: nodeContent });
    }
    const edgeId = useStore.getState().selectedEdgeId;
    if (edgeId) {
      useStore.getState().updateEdge(edgeId, { reason: edgeReason });
    }
    clearSelection();
  }, [nodeTitle, nodeContent, edgeReason, clearSelection]);

  // --- Empty ---
  if (!node && !edge) {
    return (
      <div className="panel">
        <div className="panel-empty">未选择对象</div>
      </div>
    );
  }

  // --- Node selected: tabbed view ---
  if (node) {
    const outgoingEdges = edges.filter((e) => e.source === node.id);
    const incomingEdges = edges.filter((e) => e.target === node.id);

    return (
      <div className="panel">
        <div className="panel-header">
          <span className="panel-label">{node.data.title || '未命名'}</span>
          <button className="panel-close" onClick={handleClose}>×</button>
        </div>

        {/* Tabs */}
        <div className="panel-tabs">
          <button
            className={`panel-tab ${activeTab === '属性' ? 'active' : ''}`}
            onClick={() => setActiveTab('属性')}
          >
            属性
          </button>
          <button
            className={`panel-tab ${activeTab === '关联' ? 'active' : ''}`}
            onClick={() => setActiveTab('关联')}
          >
            关联
            {outgoingEdges.length + incomingEdges.length > 0 &&
              ` (${outgoingEdges.length + incomingEdges.length})`}
          </button>
        </div>

        {/* Tab content */}
        {activeTab === '属性' && (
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
        )}

        {activeTab === '关联' && (
          <div className="panel-body">
            {/* Outgoing */}
            <div className="relation-group">
              <h4 className="relation-heading">关联出去 ({outgoingEdges.length})</h4>
              {outgoingEdges.length === 0 ? (
                <p className="relation-empty">暂无</p>
              ) : (
                outgoingEdges.map((e) => {
                  const targetNode = nodes.find((n) => n.id === e.target);
                  const isSelected = e.id === selectedEdgeId;
                  return (
                    <button
                      key={e.id}
                      className={`relation-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => { selectEdge(e.id); }}
                    >
                      <span className="relation-direction">→ {targetNode?.data?.title || e.target}</span>
                      <span className="relation-reason-preview">
                        {e.data?.reason ? e.data.reason.slice(0, 40) + (e.data.reason.length > 40 ? '...' : '') : '无理由'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Incoming */}
            <div className="relation-group">
              <h4 className="relation-heading">关联进入 ({incomingEdges.length})</h4>
              {incomingEdges.length === 0 ? (
                <p className="relation-empty">暂无</p>
              ) : (
                incomingEdges.map((e) => {
                  const sourceNode = nodes.find((n) => n.id === e.source);
                  const isSelected = e.id === selectedEdgeId;
                  return (
                    <button
                      key={e.id}
                      className={`relation-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => { selectEdge(e.id); }}
                    >
                      <span className="relation-direction">{sourceNode?.data?.title || e.source} →</span>
                      <span className="relation-reason-preview">
                        {e.data?.reason ? e.data.reason.slice(0, 40) + (e.data.reason.length > 40 ? '...' : '') : '无理由'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- Edge selected: reason editor ---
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
            <span>
              {sourceNode?.data.title || '起点'} → {targetNode?.data.title || '终点'}
            </span>
          </div>
          <label className="panel-field">
            <span>关联理由</span>
            <textarea
              value={edgeReason}
              onChange={(e) => { setEdgeReason(e.target.value); debouncedEdgeSave(); }}
              rows={5}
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
