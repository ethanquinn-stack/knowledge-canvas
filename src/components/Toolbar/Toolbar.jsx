import { useCallback, useRef, useState } from 'react';
import useStore from '../../store/useStore';
import './Toolbar.css';

export default function Toolbar({ onImport, onExport, wsName }) {
  const addNode = useStore((s) => s.addNode);
  const searchQuery = useStore((s) => s.searchQuery);
  const setSearchQuery = useStore((s) => s.setSearchQuery);
  const closeWorkspace = useStore((s) => s.closeWorkspace);
  const [searchValue, setSearchValue] = useState('');
  const searchTimer = useRef(null);

  const handleNewNode = useCallback(() => {
    const x = 300 + Math.random() * 200;
    const y = 200 + Math.random() * 200;
    addNode('新节点', x, y);
  }, [addNode]);

  const handleSearch = useCallback(
    (e) => {
      const value = e.target.value;
      setSearchValue(value);
      clearTimeout(searchTimer.current);
      searchTimer.current = setTimeout(() => {
        setSearchQuery(value);
      }, 300);
    },
    [setSearchQuery]
  );

  const handleSearchKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter') {
        clearTimeout(searchTimer.current);
        setSearchQuery(searchValue);
      }
    },
    [searchValue, setSearchQuery]
  );

  const handleClearSearch = useCallback(() => {
    setSearchValue('');
    setSearchQuery('');
  }, [setSearchQuery]);

  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <button className="tb-btn tb-btn-back" onClick={closeWorkspace}>
          ← 返回
        </button>
        <span className="toolbar-ws-name">{wsName || 'Knowledge Canvas'}</span>
      </div>
      <div className="toolbar-center">
        <button className="tb-btn tb-btn-primary" onClick={handleNewNode}>
          + 新建节点
        </button>
        <div className="search-box">
          <input
            type="text"
            placeholder="搜索知识点..."
            value={searchValue}
            onChange={handleSearch}
            onKeyDown={handleSearchKeyDown}
          />
          {searchValue && (
            <button className="search-clear" onClick={handleClearSearch}>
              ×
            </button>
          )}
        </div>
      </div>
      <div className="toolbar-right">
        <button className="tb-btn" onClick={onImport}>
          导入
        </button>
        <button className="tb-btn" onClick={onExport}>
          导出
        </button>
        <span className="toolbar-hint">双击画布创建节点</span>
      </div>
    </div>
  );
}
