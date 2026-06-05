import { useCallback, useEffect, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useReactFlow,
  useNodesState,
  useEdgesState,
  ConnectionMode,
  MarkerType,
} from '@xyflow/react';
import useStore from '../../store/useStore';
import KnowledgeNode from './KnowledgeNode';
import KnowledgeEdge from './KnowledgeEdge';
import './KnowledgeCanvas.css';

const nodeTypes = { knowledgeNode: KnowledgeNode };
const edgeTypes = { knowledgeEdge: KnowledgeEdge };

const defaultEdgeOptions = {
  type: 'knowledgeEdge',
  animated: false,
  markerEnd: {
    type: MarkerType.ArrowClosed,
    width: 16,
    height: 16,
    color: '#475569',
  },
  style: {
    strokeWidth: 2,
    stroke: '#475569',
  },
};

let pasteOffset = 0;

export default function KnowledgeCanvas({ fileInputRef, onFileChange }) {
  const storeNodes = useStore((s) => s.nodes);
  const storeEdges = useStore((s) => s.edges);
  const addNode = useStore((s) => s.addNode);
  const updateNode = useStore((s) => s.updateNode);
  const openConnectionDialog = useStore((s) => s.openConnectionDialog);
  const selectNode = useStore((s) => s.selectNode);
  const selectEdge = useStore((s) => s.selectEdge);
  const clearSelection = useStore((s) => s.clearSelection);
  const searchQuery = useStore((s) => s.searchQuery);
  const selectedNodeId = useStore((s) => s.selectedNodeId);
  const selectedEdgeId = useStore((s) => s.selectedEdgeId);
  const deleteNode = useStore((s) => s.deleteNode);
  const deleteEdge = useStore((s) => s.deleteEdge);
  const updateEdge = useStore((s) => s.updateEdge);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const pushHistory = useStore((s) => s.pushHistory);
  const setEditingNodeId = useStore((s) => s.setEditingNodeId);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const { fitView, setCenter, screenToFlowPosition } = useReactFlow();

  const isStoreSync = useRef(false);
  const dragHistoryPushed = useRef(false);

  // Sync store → React Flow
  useEffect(() => {
    isStoreSync.current = true;
    setNodes(
      storeNodes.map((n) => ({
        ...n,
        selected: n.id === selectedNodeId,
      }))
    );
    setTimeout(() => { isStoreSync.current = false; }, 0);
  }, [storeNodes, selectedNodeId, setNodes]);

  useEffect(() => {
    setEdges(
      storeEdges.map((e) => ({
        ...e,
        selected: e.id === selectedEdgeId,
      }))
    );
  }, [storeEdges, selectedEdgeId, setEdges]);

  // Handle node position changes — push history once per drag session
  const handleNodesChange = useCallback(
    (changes) => {
      onNodesChange(changes);
      for (const change of changes) {
        if (change.type === 'position' && change.position && !isStoreSync.current) {
          // Push history only on first position change of a drag
          if (!dragHistoryPushed.current) {
            pushHistory();
            dragHistoryPushed.current = true;
          }
          const storeNode = storeNodes.find((n) => n.id === change.id);
          if (storeNode) {
            const newPosition = {
              x: change.position.x !== undefined ? change.position.x : storeNode.position.x,
              y: change.position.y !== undefined ? change.position.y : storeNode.position.y,
            };
            if (newPosition.x !== storeNode.position.x || newPosition.y !== storeNode.position.y) {
              updateNode(change.id, { position: newPosition });
            }
          }
        }
        // Reset drag flag when drag ends
        if (change.type === 'position' && change.dragging === false) {
          dragHistoryPushed.current = false;
        }
      }
    },
    [onNodesChange, storeNodes, updateNode, pushHistory]
  );

  // Detect double-click on pane to create node
  const lastPaneClickRef = useRef(0);

  const handlePaneClick = useCallback(
    (event) => {
      const now = Date.now();
      if (now - lastPaneClickRef.current < 350) {
        // Double-click on blank area → create node
        const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        pasteOffset += 30;
        addNode('新节点', position.x + pasteOffset, position.y + pasteOffset);
        lastPaneClickRef.current = 0;
        return;
      }
      lastPaneClickRef.current = now;
      pasteOffset = 0;
      clearSelection();
    },
    [addNode, screenToFlowPosition, clearSelection]
  );

  const handleNodeClick = useCallback(
    (_, node) => { selectNode(node.id); },
    [selectNode]
  );

  const handleNodeDoubleClick = useCallback(
    (_, node) => { setEditingNodeId(node.id); },
    [setEditingNodeId]
  );

  // Double-click edge → toggle reason expanded/collapsed
  const handleEdgeDoubleClick = useCallback(
    (_, edge) => {
      const current = edge.data?.expanded || false;
      updateEdge(edge.id, { expanded: !current });
    },
    [updateEdge]
  );

  const handleEdgeClick = useCallback(
    (_, edge) => { selectEdge(edge.id); },
    [selectEdge]
  );

  const handleConnect = useCallback(
    (connection) => {
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;
      openConnectionDialog(
        connection.source,
        connection.target,
        connection.sourceHandle,
        connection.targetHandle
      );
    },
    [openConnectionDialog]
  );

  const isValidConnection = useCallback(
    (connection) => connection.source !== connection.target,
    []
  );

  // Delete key — immediate delete, user can Ctrl+Z to undo
  const handleKeyDown = useCallback(
    (event) => {
      if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') return;

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedNodeId) {
          deleteNode(selectedNodeId);
        } else if (selectedEdgeId) {
          deleteEdge(selectedEdgeId);
        }
        return;
      }

      // Ctrl+Z = Undo
      if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
        event.preventDefault();
        undo();
        return;
      }

      // Ctrl+Shift+Z = Redo
      if ((event.ctrlKey || event.metaKey) && event.key === 'z' && event.shiftKey) {
        event.preventDefault();
        redo();
        return;
      }

      // Ctrl+Y also common for Redo
      if ((event.ctrlKey || event.metaKey) && event.key === 'y') {
        event.preventDefault();
        redo();
      }
    },
    [selectedNodeId, selectedEdgeId, deleteNode, deleteEdge, undo, redo]
  );

  // React Flow's built-in delete handler (triggered by deleteKeyCode)
  const handleNodesDelete = useCallback(
    (deletedNodes) => {
      for (const node of deletedNodes) {
        deleteNode(node.id);
      }
    },
    [deleteNode]
  );

  const handleEdgesDelete = useCallback(
    (deletedEdges) => {
      for (const edge of deletedEdges) {
        deleteEdge(edge.id);
      }
    },
    [deleteEdge]
  );

  // Paste
  useEffect(() => {
    const handlePaste = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const text = e.clipboardData?.getData('text')?.trim();
      if (!text) return;
      e.preventDefault();
      const rfEl = document.querySelector('.react-flow');
      if (!rfEl) return;
      const rect = rfEl.getBoundingClientRect();
      const screenX = rect.left + rect.width / 2;
      const screenY = rect.top + rect.height / 2;
      const position = screenToFlowPosition({ x: screenX, y: screenY });
      pasteOffset += 30;
      addNode(text, position.x + pasteOffset, position.y + pasteOffset);
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addNode, screenToFlowPosition]);

  // Global undo/redo via Ctrl+Z / Ctrl+Shift+Z
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  // Search
  useEffect(() => {
    if (!searchQuery) return;
    const match = storeNodes.find((n) =>
      n.data.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
    if (match) {
      setCenter(match.position.x + 80, match.position.y + 30, {
        zoom: 1.5,
        duration: 600,
      });
      selectNode(match.id);
      setTimeout(() => {
        const el = document.querySelector(`[data-nodeid="${match.id}"]`);
        if (el) {
          el.classList.add('flash-node');
          setTimeout(() => el.classList.remove('flash-node'), 3000);
        }
      }, 700);
    }
  }, [searchQuery]);

  return (
    <div className="canvas-wrapper" onKeyDown={handleKeyDown} tabIndex={-1}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={handleConnect}
        isValidConnection={isValidConnection}
        onNodeClick={handleNodeClick}
        onNodeDoubleClick={handleNodeDoubleClick}
        onEdgeDoubleClick={handleEdgeDoubleClick}
        onEdgeClick={handleEdgeClick}
        onPaneClick={handlePaneClick}
        onNodesDelete={handleNodesDelete}
        onEdgesDelete={handleEdgesDelete}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        connectionMode={ConnectionMode.Strict}
        connectionLineStyle={{ stroke: '#3b82f6', strokeWidth: 2 }}
        defaultEdgeOptions={defaultEdgeOptions}
        fitView
        deleteKeyCode={['Delete', 'Backspace']}
        multiSelectionKeyCode="Shift"
        panOnDrag={[1, 2]}
        panOnScroll
        zoomOnScroll
        zoomOnDoubleClick={false}
        selectionOnDrag={false}
        selectNodesOnDrag={false}
        nodesDraggable
        nodesConnectable
        elementsSelectable
        className="knowledge-canvas"
      >
        <Background color="#e2e8f0" gap={24} size={1} />
        <Controls showInteractive={false} />
        <MiniMap
          nodeStrokeWidth={3}
          pannable
          zoomable
          style={{ border: '1px solid var(--border)' }}
        />
      </ReactFlow>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={onFileChange}
        className="hidden-file-input"
      />
    </div>
  );
}
