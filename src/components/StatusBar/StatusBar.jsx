import useStore from '../../store/useStore';
import './StatusBar.css';

export default function StatusBar() {
  const saveStatus = useStore((s) => s.saveStatus);
  const nodes = useStore((s) => s.nodes);
  const edges = useStore((s) => s.edges);

  const statusText = {
    saved: '已保存',
    saving: '保存中...',
    error: '保存失败',
  };

  return (
    <div className="statusbar">
      <div className="status-left">
        <span className={`status-dot ${saveStatus}`} />
        <span className="status-text">{statusText[saveStatus]}</span>
      </div>
      <div className="status-right">
        <span>{nodes.length} 个知识点</span>
        <span className="status-sep">|</span>
        <span>{edges.length} 条关联</span>
      </div>
    </div>
  );
}
