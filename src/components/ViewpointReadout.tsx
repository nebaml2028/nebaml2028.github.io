import React, { useState } from 'react';
import { Check, ChevronDown, Compass, Copy, RotateCcw } from 'lucide-react';
import './ViewpointReadout.css';

export interface CameraViewpoint {
  azimuthDeg: number;
  azimuthRad: number;
  polarDeg: number;
  polarRad: number;
  elevationDeg: number;
  distance: number;
  zoom: number;
  cameraPos: [number, number, number];
  target: [number, number, number];
}

interface ViewpointReadoutProps {
  viewpoint: CameraViewpoint;
  visible: boolean;
  onReset: () => void;
}

const fmtCoord = ([x, y, z]: [number, number, number]) => `${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`;

/**
 * Temporary camera viewpoint HUD displaying live spherical and Cartesian
 * angles so preferred preprogrammed camera viewpoints can be recorded.
 */
export const ViewpointReadout: React.FC<ViewpointReadoutProps> = ({
  viewpoint,
  visible,
  onReset,
}) => {
  const [expanded, setExpanded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [copied, setCopied] = useState(false);

  if (!visible) return null;

  const stopDragPropagation = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const handleCopy = async () => {
    const json = JSON.stringify(viewpoint, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy viewpoint JSON:', json);
    }
  };

  if (!expanded) {
    return (
      <button
        type="button"
        className="viewpoint-pill"
        onClick={() => setExpanded(true)}
        onPointerDown={stopDragPropagation}
      >
        <Compass size={14} />
        <span>{viewpoint.azimuthDeg.toFixed(0)}° / {viewpoint.elevationDeg.toFixed(0)}°</span>
      </button>
    );
  }

  return (
    <aside
      className="viewpoint-card"
      aria-label="Camera Viewpoint Readout"
      onPointerDown={stopDragPropagation}
      onWheel={stopDragPropagation}
    >
      <header className="viewpoint-card__header">
        <span className="viewpoint-card__title">
          <Compass size={14} />
          <span>Viewpoint</span>
        </span>
        <div className="viewpoint-card__actions">
          <button
            type="button"
            className="viewpoint-icon-btn"
            onClick={handleCopy}
            title="Copy viewpoint JSON"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
          <button
            type="button"
            className="viewpoint-icon-btn"
            onClick={onReset}
            title="Reset to default viewpoint"
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            className="viewpoint-icon-btn"
            onClick={() => setExpanded(false)}
            title="Minimize readout"
          >
            <ChevronDown size={15} />
          </button>
        </div>
      </header>

      <dl className="viewpoint-grid">
        <div className="viewpoint-grid__row">
          <dt>Azimuth</dt>
          <dd>
            {viewpoint.azimuthDeg.toFixed(1)}° <span className="viewpoint-sub">({viewpoint.azimuthRad.toFixed(2)} rad)</span>
          </dd>
        </div>
        <div className="viewpoint-grid__row">
          <dt>Elevation</dt>
          <dd>{viewpoint.elevationDeg.toFixed(1)}°</dd>
        </div>
        <div className="viewpoint-grid__row">
          <dt>Polar</dt>
          <dd>
            {viewpoint.polarDeg.toFixed(1)}° <span className="viewpoint-sub">({viewpoint.polarRad.toFixed(2)} rad)</span>
          </dd>
        </div>
        <div className="viewpoint-grid__row">
          <dt>Distance</dt>
          <dd>{viewpoint.distance.toFixed(2)}</dd>
        </div>
        <div className="viewpoint-grid__row">
          <dt>Camera XYZ</dt>
          <dd>{fmtCoord(viewpoint.cameraPos)}</dd>
        </div>
        <div className="viewpoint-grid__row">
          <dt>Target XYZ</dt>
          <dd>{fmtCoord(viewpoint.target)}</dd>
        </div>
      </dl>
    </aside>
  );
};
