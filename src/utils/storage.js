const STORAGE_KEY = 'knowledge-canvas-data';
const API = '/api/data';

// Instant sync load from localStorage for fast startup
export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      return { nodes: data.nodes || [], edges: data.edges || [] };
    }
  } catch {}
  return { nodes: [], edges: [] };
}

// Called once on app mount — pulls from server file if available
export async function loadFromServer() {
  try {
    const res = await fetch(API);
    if (!res.ok) return null;
    const data = await res.json();
    // Sync localStorage with server data
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { nodes: data.nodes || [], edges: data.edges || [] };
  } catch {
    return null;
  }
}

// Save to both localStorage (instant) and server file (durable)
export function saveData(nodes, edges) {
  const json = JSON.stringify({ nodes, edges });
  try {
    localStorage.setItem(STORAGE_KEY, json);
  } catch {}
  fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: json,
  }).catch(() => {});
}
