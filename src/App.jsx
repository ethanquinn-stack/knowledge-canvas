import { useCallback, useRef } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import useStore from './store/useStore';
import Toolbar from './components/Toolbar/Toolbar';
import KnowledgeCanvas from './components/Canvas/KnowledgeCanvas';
import PropertyPanel from './components/PropertyPanel/PropertyPanel';
import StatusBar from './components/StatusBar/StatusBar';
import ConnectionDialog from './components/ConnectionDialog/ConnectionDialog';
import ContextMenu from './components/ContextMenu/ContextMenu';
import './App.css';

export default function App() {
  const fileInputRef = useRef(null);
  const importData = useStore((s) => s.importData);
  const exportJSON = useStore((s) => s.exportJSON);
  const closeContextMenu = useStore((s) => s.closeContextMenu);

  const handleImport = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const ok = importData(ev.target.result);
        if (!ok) alert('导入失败：JSON 格式不正确');
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [importData]
  );

  const handleExport = useCallback(() => {
    const json = exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knowledge-canvas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [exportJSON]);

  return (
    <ReactFlowProvider>
      <div className="app" onMouseDown={() => closeContextMenu()}>
        <Toolbar onImport={handleImport} onExport={handleExport} />
        <div className="app-body">
          <KnowledgeCanvas fileInputRef={fileInputRef} onFileChange={handleFileChange} />
          <PropertyPanel />
        </div>
        <StatusBar />
        <ConnectionDialog />
        <ContextMenu />
      </div>
    </ReactFlowProvider>
  );
}
