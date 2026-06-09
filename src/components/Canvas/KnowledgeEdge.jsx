import { useCallback, useMemo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
} from '@xyflow/react';
import useStore from '../../store/useStore';
import './KnowledgeEdge.css';

const SUMMARY_LENGTH = 30;

function truncate(text, limit) {
  if (text.length <= limit) return text;
  return text.slice(0, limit) + '...';
}

export default function KnowledgeEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
  markerEnd,
  style,
}) {
  const selectEdge = useStore((s) => s.selectEdge);
  const allEdges = useStore((s) => s.edges);
  const nodes = useStore((s) => s.nodes);

  const sourceNode = nodes.find((n) => n.id === source);
  const targetNode = nodes.find((n) => n.id === target);
  const sourceTitle = sourceNode?.data?.title || source;
  const targetTitle = targetNode?.data?.title || target;

  const { curvatureOffset, labelOffset } = useMemo(() => {
    const siblings = allEdges.filter(
      (e) =>
        (e.source === source && e.target === target) ||
        (e.source === target && e.target === source)
    );
    const index = siblings.findIndex((e) => e.id === id);
    if (siblings.length <= 1) return { curvatureOffset: 0, labelOffset: 0 };
    const baseOffset = 0.3;
    const step = 0.15;
    const idx = Math.floor(index / 2);
    const sign = index % 2 === 0 ? 1 : -1;
    const curveOff = sign * (baseOffset + idx * step);
    return { curvatureOffset: curveOff, labelOffset: curveOff * 30 };
  }, [allEdges, id, source, target]);

  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 10,
    offset: curvatureOffset * 80,
  });

  const handleClick = useCallback(
    (e) => {
      e.stopPropagation();
      selectEdge(id);
    },
    [id, selectEdge]
  );

  const reason = data?.reason || '';
  const expanded = data?.expanded || false;
  const overLimit = reason.length > SUMMARY_LENGTH;
  const displayText = overLimit && !expanded ? truncate(reason, SUMMARY_LENGTH) : reason;

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: selected ? '#3b82f6' : style?.stroke,
          strokeWidth: selected ? 3 : style?.strokeWidth,
        }}
      />
      <EdgeLabelRenderer>
        <div
          className={`edge-label-container ${selected ? 'selected' : ''}`}
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY + labelOffset}px)`,
            pointerEvents: 'all',
          }}
          onClick={handleClick}
        >
          <div className="edge-direction">
            [{sourceTitle} → {targetTitle}]
          </div>
          <div className="edge-label-reason">
            {displayText.split('\n').map((line, i) => (
              <span key={i} className="reason-line">
                {line}
              </span>
            ))}
          </div>
          {overLimit && !expanded && (
            <span className="reason-toggle-hint">双击展开</span>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
