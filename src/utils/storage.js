const STORAGE_KEY = 'knowledge-canvas-data';
const API = '/api/data';
const CURRENT_VERSION = 2;

function defaultAppData() {
  return {
    version: CURRENT_VERSION,
    workspaces: {},
    workspaceOrder: [],
    archived: {},
    archivedOrder: [],
    trash: {},
    trashOrder: [],
    activeWorkspaceId: null,
  };
}

// Migrate legacy v1 format ({nodes, edges}) to v2 workspace format
function migrateData(data) {
  if (!data || data.version === undefined) {
    // v1 format or empty — wrap into a default workspace
    const appData = defaultAppData();
    const nodes = data?.nodes || [];
    const edges = data?.edges || [];
    if (nodes.length > 0 || edges.length > 0) {
      const now = new Date().toISOString();
      const id = 'ws_' + now.replace(/[^0-9]/g, '').slice(0, 14);
      appData.workspaces[id] = {
        id,
        name: '默认知识库',
        description: '',
        tags: [],
        color: null,
        favorite: false,
        nodes,
        edges,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
      };
      appData.workspaceOrder = [id];
      appData.activeWorkspaceId = id;
    }
    return appData;
  }
  if (data.version === CURRENT_VERSION) return data;
  return defaultAppData();
}

// Instant sync load from localStorage for fast startup
export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      return migrateData(data);
    }
  } catch {}
  return defaultAppData();
}

// Called once on app mount — pulls from server file if available
export async function loadFromServer() {
  try {
    const res = await fetch(API);
    if (!res.ok) return null;
    const data = await res.json();
    const appData = migrateData(data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    return appData;
  } catch {
    return null;
  }
}

// Save full AppData to both localStorage and server
export function saveData(appData) {
  const json = JSON.stringify(appData);
  try {
    localStorage.setItem(STORAGE_KEY, json);
  } catch {}
  fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: json,
  }).catch(() => {});
}
