import { create } from 'zustand';
import { generateId } from '../utils/id';
import { loadData, saveData, loadFromServer } from '../utils/storage';

const appData = loadData();
const MAX_HISTORY = 50;
const RECENT_LIMIT = 10;
const TRASH_DAYS = 30;

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function buildAppData(get) {
  const { workspaces, workspaceOrder, archived, archivedOrder, trash, trashOrder, activeWorkspaceId } = get();
  return {
    version: 2,
    workspaces,
    workspaceOrder,
    archived,
    archivedOrder,
    trash,
    trashOrder,
    activeWorkspaceId,
  };
}

let saveTimer = null;
function autoSave(set, get) {
  set({ saveStatus: 'saving' });
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const state = get();
    // Sync nodes/edges back to workspace cache
    if (state.activeWorkspaceId && state.workspaces[state.activeWorkspaceId]) {
      const workspaces = { ...state.workspaces };
      workspaces[state.activeWorkspaceId] = {
        ...workspaces[state.activeWorkspaceId],
        nodes: clone(state.nodes),
        edges: clone(state.edges),
        updatedAt: new Date().toISOString(),
      };
      set({ workspaces });
    }
    // Daily cleanup check
    const today = new Date().toISOString().slice(0, 10);
    const stateAfter = get();
    if (stateAfter.lastCleanupDate !== today) {
      set({ lastCleanupDate: today });
      cleanupTrash(set, get);
    }
    saveData(buildAppData(get));
    set({ saveStatus: 'saved' });
  }, 300);
}

function cleanupTrash(set, get) {
  const { trash, trashOrder } = get();
  const cutoff = Date.now() - TRASH_DAYS * 86400000;
  const toRemove = [];
  for (const id of trashOrder) {
    if (trash[id] && new Date(trash[id].trashedAt).getTime() < cutoff) {
      toRemove.push(id);
    }
  }
  if (toRemove.length === 0) return;
  const newTrash = { ...trash };
  toRemove.forEach(id => delete newTrash[id]);
  set({
    trash: newTrash,
    trashOrder: trashOrder.filter(id => !toRemove.includes(id)),
  });
}

// Build initial canvas state from active workspace
let initialNodes = [];
let initialEdges = [];
let initialPage = 'home';
let initialActiveId = appData.activeWorkspaceId;

if (initialActiveId && appData.workspaces[initialActiveId]) {
  const ws = appData.workspaces[initialActiveId];
  initialNodes = clone(ws.nodes);
  initialEdges = clone(ws.edges);
  initialPage = 'canvas';
}

const useStore = create((set, get) => ({
  // ── Workspace Management ──
  workspaces: appData.workspaces || {},
  workspaceOrder: appData.workspaceOrder || [],
  archived: appData.archived || {},
  archivedOrder: appData.archivedOrder || [],
  trash: appData.trash || {},
  trashOrder: appData.trashOrder || [],
  activeWorkspaceId: initialActiveId,

  // ── Page Routing ──
  page: initialPage,
  homeSearch: '',
  lastCleanupDate: new Date().toISOString().slice(0, 10),

  // ── Canvas Data ──
  nodes: initialNodes,
  edges: initialEdges,

  // ── History ──
  history: [{ nodes: clone(initialNodes), edges: clone(initialEdges) }],
  historyIndex: 0,

  // ── UI State ──
  selectedNodeId: null,
  selectedEdgeId: null,
  saveStatus: 'saved',
  searchQuery: '',
  editingNodeId: null,
  contextMenu: null,
  connectionDialog: null,

  // ── Workspace Actions ──

  createWorkspace: (name) => {
    const now = new Date().toISOString();
    const id = 'ws_' + now.replace(/[^0-9]/g, '').slice(0, 14);
    const ws = {
      id,
      name: name || '未命名知识库',
      description: '',
      tags: [],
      color: null,
      favorite: false,
      nodes: [],
      edges: [],
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: null,
    };
    set({
      workspaces: { ...get().workspaces, [id]: ws },
      workspaceOrder: [id, ...get().workspaceOrder],
    });
    saveData(buildAppData(get));
    return id;
  },

  openWorkspace: (id) => {
    const ws = get().workspaces[id];
    if (!ws) return;
    const nodes = clone(ws.nodes);
    const edges = clone(ws.edges);
    const now = new Date().toISOString();
    const workspaces = { ...get().workspaces };
    workspaces[id] = { ...ws, lastOpenedAt: now };
    // Move to front of recent order
    const order = get().workspaceOrder.filter(oid => oid !== id);
    order.unshift(id);
    set({
      workspaces,
      workspaceOrder: order,
      activeWorkspaceId: id,
      nodes,
      edges,
      history: [{ nodes: clone(nodes), edges: clone(edges) }],
      historyIndex: 0,
      page: 'canvas',
      selectedNodeId: null,
      selectedEdgeId: null,
      editingNodeId: null,
      searchQuery: '',
    });
    saveData(buildAppData(get));
  },

  closeWorkspace: () => {
    const { activeWorkspaceId, nodes, edges, workspaces } = get();
    if (activeWorkspaceId && workspaces[activeWorkspaceId]) {
      const updated = { ...workspaces };
      updated[activeWorkspaceId] = {
        ...updated[activeWorkspaceId],
        nodes: clone(nodes),
        edges: clone(edges),
        updatedAt: new Date().toISOString(),
      };
      set({ workspaces: updated });
    }
    set({
      activeWorkspaceId: null,
      nodes: [],
      edges: [],
      history: [{ nodes: [], edges: [] }],
      historyIndex: 0,
      page: 'home',
      selectedNodeId: null,
      selectedEdgeId: null,
      editingNodeId: null,
      searchQuery: '',
    });
    saveData(buildAppData(get));
  },

  renameWorkspace: (id, name) => {
    const ws = get().workspaces[id];
    if (!ws) return;
    const workspaces = { ...get().workspaces };
    workspaces[id] = { ...ws, name, updatedAt: new Date().toISOString() };
    set({ workspaces });
    saveData(buildAppData(get));
  },

  toggleFavorite: (id) => {
    const ws = get().workspaces[id];
    if (!ws) return;
    const workspaces = { ...get().workspaces };
    workspaces[id] = { ...ws, favorite: !ws.favorite };
    set({ workspaces });
    saveData(buildAppData(get));
  },

  duplicateWorkspace: (id) => {
    const ws = get().workspaces[id] || get().archived[id];
    if (!ws) return null;
    const now = new Date().toISOString();
    const newId = 'ws_' + now.replace(/[^0-9]/g, '').slice(0, 14);
    const newWs = {
      ...clone(ws),
      id: newId,
      name: `${ws.name} - 副本`,
      favorite: false,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: null,
    };
    set({
      workspaces: { ...get().workspaces, [newId]: newWs },
      workspaceOrder: [newId, ...get().workspaceOrder],
    });
    saveData(buildAppData(get));
    return newId;
  },

  // ── Archive Actions ──

  archiveWorkspace: (id, reason) => {
    const ws = get().workspaces[id];
    if (!ws) return;
    const now = new Date().toISOString();
    const archivedWs = {
      ...ws,
      archivedAt: now,
      archiveReason: reason || null,
    };
    const workspaces = { ...get().workspaces };
    delete workspaces[id];
    const isActive = get().activeWorkspaceId === id;
    set({
      workspaces,
      workspaceOrder: get().workspaceOrder.filter(oid => oid !== id),
      archived: { ...get().archived, [id]: archivedWs },
      archivedOrder: [id, ...get().archivedOrder],
    });
    if (isActive) {
      set({
        activeWorkspaceId: null,
        nodes: [],
        edges: [],
        history: [{ nodes: [], edges: [] }],
        historyIndex: 0,
        page: 'home',
        selectedNodeId: null,
        selectedEdgeId: null,
        editingNodeId: null,
      });
    }
    saveData(buildAppData(get));
  },

  restoreArchived: (id) => {
    const ws = get().archived[id];
    if (!ws) return;
    const now = new Date().toISOString();
    const { archivedAt, archiveReason, ...restored } = ws;
    restored.updatedAt = now;
    const archived = { ...get().archived };
    delete archived[id];
    set({
      archived,
      archivedOrder: get().archivedOrder.filter(oid => oid !== id),
      workspaces: { ...get().workspaces, [id]: restored },
      workspaceOrder: [id, ...get().workspaceOrder],
    });
    saveData(buildAppData(get));
  },

  deleteArchived: (id, reason) => {
    const ws = get().archived[id];
    if (!ws) return;
    const now = new Date().toISOString();
    const trashId = 'tr_' + now.replace(/[^0-9]/g, '').slice(0, 14);
    const trashed = {
      id: trashId,
      originalId: id,
      name: ws.name,
      description: ws.description,
      nodes: ws.nodes,
      edges: ws.edges,
      createdAt: ws.createdAt,
      updatedAt: ws.updatedAt,
      trashedAt: now,
      deleteReason: reason || '',
    };
    const archived = { ...get().archived };
    delete archived[id];
    set({
      archived,
      archivedOrder: get().archivedOrder.filter(oid => oid !== id),
      trash: { ...get().trash, [trashId]: trashed },
      trashOrder: [trashId, ...get().trashOrder],
    });
    saveData(buildAppData(get));
  },

  deleteWorkspaceDirect: (id) => {
    const ws = get().workspaces[id];
    if (!ws) return;
    const now = new Date().toISOString();
    const trashId = 'tr_' + now.replace(/[^0-9]/g, '').slice(0, 14);
    const trashed = {
      id: trashId,
      originalId: id,
      name: ws.name,
      description: ws.description,
      nodes: ws.nodes,
      edges: ws.edges,
      createdAt: ws.createdAt,
      updatedAt: ws.updatedAt,
      trashedAt: now,
      deleteReason: '',
    };
    const workspaces = { ...get().workspaces };
    delete workspaces[id];
    const isActive = get().activeWorkspaceId === id;
    set({
      workspaces,
      workspaceOrder: get().workspaceOrder.filter(oid => oid !== id),
      trash: { ...get().trash, [trashId]: trashed },
      trashOrder: [trashId, ...get().trashOrder],
    });
    if (isActive) {
      set({
        activeWorkspaceId: null,
        nodes: [],
        edges: [],
        history: [{ nodes: [], edges: [] }],
        historyIndex: 0,
        page: 'home',
        selectedNodeId: null,
        selectedEdgeId: null,
        editingNodeId: null,
      });
    }
    saveData(buildAppData(get));
  },

  // ── Trash Actions ──

  restoreFromTrash: (trashId) => {
    const entry = get().trash[trashId];
    if (!entry) return;
    const now = new Date().toISOString();
    const restored = {
      id: entry.originalId,
      name: entry.name,
      description: entry.description,
      tags: [],
      color: null,
      favorite: false,
      nodes: entry.nodes,
      edges: entry.edges,
      createdAt: entry.createdAt,
      updatedAt: now,
      lastOpenedAt: null,
    };
    const trash = { ...get().trash };
    delete trash[trashId];
    set({
      trash,
      trashOrder: get().trashOrder.filter(oid => oid !== trashId),
      workspaces: { ...get().workspaces, [entry.originalId]: restored },
      workspaceOrder: [entry.originalId, ...get().workspaceOrder],
    });
    saveData(buildAppData(get));
  },

  permanentlyDelete: (trashId) => {
    const trash = { ...get().trash };
    delete trash[trashId];
    set({
      trash,
      trashOrder: get().trashOrder.filter(oid => oid !== trashId),
    });
    saveData(buildAppData(get));
  },

  emptyTrash: () => {
    set({ trash: {}, trashOrder: [] });
    saveData(buildAppData(get));
  },

  cleanupOldTrash: () => {
    cleanupTrash(set, get);
    saveData(buildAppData(get));
  },

  // ── Page Actions ──

  navigateTo: (page) => set({ page }),

  setHomeSearch: (q) => set({ homeSearch: q }),

  // ── Search ──

  searchWorkspaces: (query) => {
    const q = query.toLowerCase().trim();
    const { workspaces, workspaceOrder } = get();
    if (!q) return workspaceOrder.map(id => workspaces[id]).filter(Boolean);
    return workspaceOrder
      .map(id => workspaces[id])
      .filter(ws => ws && (
        ws.name.toLowerCase().includes(q) ||
        (ws.description && ws.description.toLowerCase().includes(q)) ||
        (ws.tags && ws.tags.some(t => t.toLowerCase().includes(q)))
      ));
  },

  searchNodes: (query) => {
    const q = query.toLowerCase();
    return get().nodes.filter((n) =>
      n.data.title.toLowerCase().includes(q)
    );
  },

  // ── History ──

  pushHistory: () => {
    const { nodes, edges, history, historyIndex } = get();
    const snapshot = { nodes: clone(nodes), edges: clone(edges) };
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
    autoSave(set, get);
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
    autoSave(set, get);
  },

  // ── Node Actions ──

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
    autoSave(set, get);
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
    autoSave(set, get);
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
    autoSave(set, get);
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
    autoSave(set, get);
  },

  // ── Edge Actions ──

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
    autoSave(set, get);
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
    autoSave(set, get);
  },

  deleteEdge: (id) => {
    get().pushHistory();
    const edges = get().edges.filter((e) => e.id !== id);
    set({ edges, selectedEdgeId: null });
    autoSave(set, get);
  },

  // ── Selection ──

  selectNode: (id) => set({ selectedNodeId: id, selectedEdgeId: null }),
  selectEdge: (id) => set({ selectedEdgeId: id, selectedNodeId: null }),
  clearSelection: () => set({ selectedNodeId: null, selectedEdgeId: null }),

  // ── UI Actions ──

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

  // ── Export / Import ──

  exportActiveWorkspace: () => {
    const { activeWorkspaceId, workspaces, nodes, edges } = get();
    const ws = workspaces[activeWorkspaceId];
    const name = ws?.name || 'knowledge-canvas';
    return JSON.stringify({
      name,
      description: ws?.description || '',
      nodes,
      edges,
    }, null, 2);
  },

  importWorkspace: (json) => {
    try {
      const data = typeof json === 'string' ? JSON.parse(json) : json;
      if (!data.nodes || !data.edges) throw new Error('Invalid format');

      let name = data.name || '导入的知识库';
      const existingNames = Object.values(get().workspaces).map(w => w.name);
      if (existingNames.includes(name)) {
        let i = 1;
        while (existingNames.includes(`${name} (${i})`)) i++;
        name = `${name} (${i})`;
      }

      const now = new Date().toISOString();
      const id = 'ws_' + now.replace(/[^0-9]/g, '').slice(0, 14);
      const ws = {
        id,
        name,
        description: data.description || '',
        tags: [],
        color: null,
        favorite: false,
        nodes: data.nodes,
        edges: data.edges,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
      };
      set({
        workspaces: { ...get().workspaces, [id]: ws },
        workspaceOrder: [id, ...get().workspaceOrder],
      });
      saveData(buildAppData(get));
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  },
}));

// On startup: sync from server, run cleanup
if (typeof window !== 'undefined') {
  loadFromServer().then((serverData) => {
    if (serverData) {
      useStore.setState({
        workspaces: serverData.workspaces || {},
        workspaceOrder: serverData.workspaceOrder || [],
        archived: serverData.archived || {},
        archivedOrder: serverData.archivedOrder || [],
        trash: serverData.trash || {},
        trashOrder: serverData.trashOrder || [],
        activeWorkspaceId: serverData.activeWorkspaceId || null,
      });
      // Reload canvas if there's an active workspace
      const activeId = serverData.activeWorkspaceId;
      if (activeId && serverData.workspaces[activeId]) {
        const ws = serverData.workspaces[activeId];
        useStore.setState({
          nodes: clone(ws.nodes),
          edges: clone(ws.edges),
          history: [{ nodes: clone(ws.nodes), edges: clone(ws.edges) }],
          historyIndex: 0,
          page: 'canvas',
        });
      }
    }
    // Run cleanup on startup
    useStore.getState().cleanupOldTrash();
  });

  // Also run cleanup immediately from localStorage data
  useStore.getState().cleanupOldTrash();
}

export default useStore;
