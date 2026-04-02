import React from 'react';

interface ProgressBarProps {
  value: number; // 0–100
  showLabel?: boolean;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ value, showLabel = true }) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
      <div className="progress-bar-wrap" style={{ flex: 1 }}>
        <div
          className="progress-bar-fill"
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <span
          style={{
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            fontFamily: "'JetBrains Mono', monospace",
            minWidth: '34px',
            textAlign: 'right',
          }}
        >
          {Math.round(clamped)}%
        </span>
      )}
    </div>
  );
};

export default ProgressBar;
