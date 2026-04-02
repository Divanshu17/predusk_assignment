import React from 'react';
import type { JobStatus } from '../types';

interface StatusBadgeProps {
  status: JobStatus;
  animate?: boolean;
}

const css = `
  .status-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 11px;
    border-radius: 20px;
    font-family: 'DM Sans', sans-serif;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: capitalize;
    white-space: nowrap;
    border: 1.5px solid transparent;
    line-height: 1;
  }

  .status-badge-queued {
    color: #92400e;
    background: #fef3c7;
    border-color: #fcd34d;
  }
  .status-badge-processing {
    color: #1e40af;
    background: #dbeafe;
    border-color: #93c5fd;
  }
  .status-badge-completed {
    color: #065f46;
    background: #d1fae5;
    border-color: #6ee7b7;
  }
  .status-badge-failed {
    color: #991b1b;
    background: #fee2e2;
    border-color: #fca5a5;
  }
  .status-badge-finalized {
    color: #4c1d95;
    background: #ede9fe;
    border-color: #c4b5fd;
  }

  /* Dot */
  .status-badge-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .status-badge-queued     .status-badge-dot { background: #f59e0b; }
  .status-badge-processing .status-badge-dot { background: #3b82f6; }
  .status-badge-completed  .status-badge-dot { background: #10b981; }
  .status-badge-failed     .status-badge-dot { background: #ef4444; }
  .status-badge-finalized  .status-badge-dot { background: #8b5cf6; }

  /* Pulse animation for active states */
  @keyframes badge-pulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.4; }
  }
  .status-badge-queued     .status-badge-dot--animate,
  .status-badge-processing .status-badge-dot--animate {
    animation: badge-pulse 1.4s ease-in-out infinite;
  }
`;

const labels: Record<JobStatus, string> = {
  queued:     'Queued',
  processing: 'Processing',
  completed:  'Completed',
  failed:     'Failed',
  finalized:  'Finalized',
};

const animatedStatuses: JobStatus[] = ['queued', 'processing'];

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, animate = true }) => {
  const shouldAnimate = animate && animatedStatuses.includes(status);

  return (
    <>
      <style>{css}</style>
      <span className={`status-badge status-badge-${status}`}>
        <span className={`status-badge-dot${shouldAnimate ? ' status-badge-dot--animate' : ''}`} />
        {labels[status]}
      </span>
    </>
  );
};

export default StatusBadge;