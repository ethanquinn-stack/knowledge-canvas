import { useCallback, useRef } from 'react';
import useStore from '../../store/useStore';
import Toolbar from '../Toolbar/Toolbar';
import KnowledgeCanvas from './KnowledgeCanvas';
import PropertyPanel from '../PropertyPanel/PropertyPanel';
import StatusBar from '../StatusBar/StatusBar';
import ConnectionDialog from '../ConnectionDialog/ConnectionDialog';
import ContextMenu from '../ContextMenu/ContextMenu';

export default function CanvasPage() {
  const fileInputRef = useRef(null);
  const importWorkspace = useStore((s) => s.importWorkspace);
  const exportActiveWorkspace = useStore((s) => s.exportActiveWorkspace);
  const closeContextMenu = useStore((s) => s.closeContextMenu);
  const activeWorkspaceId = useStore((s) => s.activeWorkspaceId);
  const workspaces = useStore((s) => s.workspaces);

  const ws = workspaces[activeWorkspaceId];
  const wsName = ws?.name || 'knowledge-canvas';

  const handleImport = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const ok = importWorkspace(ev.target.result);
        if (!ok) alert('导入失败：JSON 格式不正确');
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [importWorkspace]
  );

  const handleExport = useCallback(() => {
    const json = exportActiveWorkspace();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = wsName.replace(/[^a-zA-Z0-9一-鿿_-]/g, '_');
    a.download = `${safeName}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [exportActiveWorkspace, wsName]);

  return (
    <div className="app" onMouseDown={() => closeContextMenu()}>
      <Toolbar onImport={handleImport} onExport={handleExport} wsName={wsName} />
      <div className="app-body">
        <KnowledgeCanvas fileInputRef={fileInputRef} onFileChange={handleFileChange} />
        <PropertyPanel />
      </div>
      <StatusBar />
      <ConnectionDialog />
      <ContextMenu />
    </div>
  );
}
