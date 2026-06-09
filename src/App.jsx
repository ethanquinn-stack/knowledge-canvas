import { useEffect } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import useStore from './store/useStore';
import HomePage from './components/Home/HomePage';
import CanvasPage from './components/Canvas/CanvasPage';
import ArchivePage from './components/Archive/ArchivePage';
import TrashPage from './components/Trash/TrashPage';
import './App.css';

export default function App() {
  const page = useStore((s) => s.page);
  const cleanupOldTrash = useStore((s) => s.cleanupOldTrash);

  useEffect(() => {
    cleanupOldTrash();
  }, []);

  return (
    <ReactFlowProvider>
      {page === 'home' && <HomePage />}
      {page === 'canvas' && <CanvasPage />}
      {page === 'archive' && <ArchivePage />}
      {page === 'trash' && <TrashPage />}
    </ReactFlowProvider>
  );
}
