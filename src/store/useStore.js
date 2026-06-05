import { create } from 'zustand';
import { generateId } from '../utils/id';
import { loadData, saveData, loadFromServer } from '../utils/storage';

const initial = loadData();
const MAX_HISTORY = 50;

// Deep clone for history snapshots
function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

// Debounced save
let saveTimer = null;
function autoSave(nodes, edges, set) {
  set({ saveStatus: 'saving' });
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveData(nodes, edges);
    set({ saveStatus: 'saved' });
  }, 300);
}

const useStore = create((set, get) => ({
  // Data
  nodes: initial.nodes,
  edges: initial.edges,

  // History stack
  history: [{ nodes: clone(initial.nodes), edges: clone(initial.edges) }],
  historyIndex: 0,

  // UI state
  selectedNodeId: null,
  selectedEdgeId: null,
  saveStatus: 'saved',
  searchQuery: '',
  editingNodeId: null,

  // Context menu
  contextMenu: null,

  // Connection dialog
  connectionDialog: null,

  // --- History ---

  pushHistory: () => {
    const { nodes, edges, history, historyIndex } = get();
    const snapshot = { nodes: clone(nodes), edges: clone(edges) };
    // Truncate future and push current
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(snapshot);
    if (newHistory.length > MAX_HISTORY) newHistory.shift();
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const newIndex = historyIndex - 1;
    const snapshot = history[newIndex];
    set({
      nodes: clone(snapshot.nodes),
      edges: clone(snapshot.edges),
      historyIndex: newIndex,
      selectedNodeId: null,
      selectedEdgeId: null,
      editingNodeId: null,
    });
    autoSave(snapshot.nodes, snapshot.edges, set);
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const newIndex = historyIndex + 1;
    const snapshot = history[newIndex];
    set({
      nodes: clone(snapshot.nodes),
      edges: clone(snapshot.edges),
      historyIndex: newIndex,
      selectedNodeId: null,
      selectedEdgeId: null,
      editingNodeId: null,
    });
    autoSave(snapshot.nodes, snapshot.edges, set);
  },

  // --- Node Actions ---

  addNode: (title, x, y) => {
    get().pushHistory();
    const now = new Date().toISOString();
    const node = {
      id: generateId(),
      type: 'knowledgeNode',
      position: { x, y },
      data: { title: title || '', content: '' },
      createdAt: now,
      updatedAt: now,
    };
    const nodes = [...get().nodes, node];
    set({ nodes });
    autoSave(nodes, get().edges, set);
    return node;
  },

  updateNode: (id, updates) => {
    get().pushHistory();
    const now = new Date().toISOString();
    const nodes = get().nodes.map((n) => {
      if (n.id !== id) return n;
      const { position, ...dataUpdates } = updates;
      return {
        ...n,
        position: position ? { ...n.position, ...position } : n.position,
        data: Object.keys(dataUpdates).length > 0
          ? { ...n.data, ...dataUpdates }
          : n.data,
        updatedAt: now,
      };
    });
    set({ nodes });
    autoSave(nodes, get().edges, set);
  },

  deleteNode: (id) => {
    get().pushHistory();
    const nodes = get().nodes.filter((n) => n.id !== id);
    const edges = get().edges.filter(
      (e) => e.source !== id && e.target !== id
    );
    set({
      nodes,
      edges,
      selectedNodeId: get().selectedNodeId === id ? null : get().selectedNodeId,
      selectedEdgeId: null,
      editingNodeId: get().editingNodeId === id ? null : get().editingNodeId,
    });
    autoSave(nodes, edges, set);
  },

  duplicateNode: (id) => {
    get().pushHistory();
    const node = get().nodes.find((n) => n.id === id);
    if (!node) return;
    const now = new Date().toISOString();
    const newNode = {
      id: generateId(),
      type: 'knowledgeNode',
      position: { x: node.position.x + 40, y: node.position.y + 40 },
      data: { ...node.data },
      createdAt: now,
      updatedAt: now,
    };
    const nodes = [...get().nodes, newNode];
    set({ nodes });
    autoSave(nodes, get().edges, set);
  },

  // --- Edge Actions ---

  addEdge: (source, target, reason, sourceHandle, targetHandle) => {
    get().pushHistory();
    const now = new Date().toISOString();
    const edge = {
      id: generateId(),
      source,
      target,
      sourceHandle: sourceHandle || null,
      targetHandle: targetHandle || null,
      type: 'knowledgeEdge',
      data: { reason: reason || '', expanded: false },
      createdAt: now,
      updatedAt: now,
    };
    const edges = [...get().edges, edge];
    set({ edges, connectionDialog: null });
    autoSave(get().nodes, edges, set);
    return edge;
  },

  updateEdge: (id, data) => {
    get().pushHistory();
    const now = new Date().toISOString();
    const edges = get().edges.map((e) =>
      e.id === id
        ? { ...e, data: { ...e.data, ...data }, updatedAt: now }
        : e
    );
    set({ edges });
    autoSave(get().nodes, edges, set);
  },

  deleteEdge: (id) => {
    get().pushHistory();
    const edges = get().edges.filter((e) => e.id !== id);
    set({ edges, selectedEdgeId: null });
    autoSave(get().nodes, edges, set);
  },

  // --- Selection ---

  selectNode: (id) => {
    set({ selectedNodeId: id, selectedEdgeId: null });
  },

  selectEdge: (id) => {
    set({ selectedEdgeId: id, selectedNodeId: null });
  },

  clearSelection: () => {
    set({ selectedNodeId: null, selectedEdgeId: null });
  },

  // --- UI Actions ---

  setSearchQuery: (q) => set({ searchQuery: q }),
  setEditingNodeId: (id) => set({ editingNodeId: id }),
  setSaveStatus: (s) => set({ saveStatus: s }),

  openContextMenu: (x, y, nodeId) =>
    set({ contextMenu: { x, y, nodeId } }),
  closeContextMenu: () =>
    set({ contextMenu: null }),

  openConnectionDialog: (sourceId, targetId, sourceHandle, targetHandle) =>
    set({ connectionDialog: { sourceId, targetId, sourceHandle, targetHandle } }),
  closeConnectionDialog: () =>
    set({ connectionDialog: null }),

  // --- Search ---

  searchNodes: (query) => {
    const q = query.toLowerCase();
    return get().nodes.filter((n) =>
      n.data.title.toLowerCase().includes(q)
    );
  },

  // --- Export / Import ---

  exportJSON: () => {
    const { nodes, edges } = get();
    return JSON.stringify({ nodes, edges }, null, 2);
  },

  importData: (json) => {
    try {
      const data = typeof json === 'string' ? JSON.parse(json) : json;
      if (!data.nodes || !data.edges) throw new Error('Invalid format');
      get().pushHistory();
      set({
        nodes: data.nodes,
        edges: data.edges,
        selectedNodeId: null,
        selectedEdgeId: null,
        editingNodeId: null,
        saveStatus: 'saving',
      });
      autoSave(data.nodes, data.edges, set);
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  },
}));

// On startup, sync from server file (if available) to restore data after cache clear
if (typeof window !== 'undefined') {
  loadFromServer().then((data) => {
    if (data && (data.nodes.length > 0 || data.edges.length > 0)) {
      useStore.setState({
        nodes: data.nodes,
        edges: data.edges,
        history: [{ nodes: clone(data.nodes), edges: clone(data.edges) }],
        historyIndex: 0,
      });
    }
  });
}

export default useStore;
