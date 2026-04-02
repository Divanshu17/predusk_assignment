import React, { useEffect, useRef, useState } from 'react';
import { createProgressEventSource } from '../api/client';
import type { ProgressEvent } from '../types';

interface LiveProgressProps {
  jobId: string;
  initialProgress: number;
  onUpdate?: (event: ProgressEvent) => void;
}

const STAGES = [
  { key: 'job_queued',       label: 'Job Queued' },
  { key: 'document_received',label: 'Document Received' },
  { key: 'parsing_started',  label: 'Parsing Started' },
  { key: 'parsing_completed',label: 'Parsing Completed' },
  { key: 'extraction_started',label: 'Extraction Started' },
  { key: 'extraction_completed', label: 'Extraction Completed' },
  { key: 'storing_result',   label: 'Storing Result' },
  { key: 'job_completed',    label: 'Job Completed' },
];

const LiveProgress: React.FC<LiveProgressProps> = ({ jobId, initialProgress, onUpdate }) => {
  const [progress, setProgress] = useState(initialProgress);
  const [currentStage, setCurrentStage] = useState<string>('');
  const [events, setEvents] = useState<ProgressEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = createProgressEventSource(jobId);
    esRef.current = es;

    es.onopen = () => setConnected(true);

    es.onmessage = (e) => {
      try {
        const payload: ProgressEvent = JSON.parse(e.data);
        if (payload.event === 'connected') return;

        setProgress(payload.progress);
        setCurrentStage(payload.stage);
        setEvents((prev) => [payload, ...prev].slice(0, 20));

        if (onUpdate) onUpdate(payload);

        if (payload.event === 'job_completed' || payload.event === 'job_failed') {
          es.close();
          setConnected(false);
        }
      } catch {}
    };

    es.onerror = () => {
      setConnected(false);
      es.close();
    };

    return () => { es.close(); };
  }, [jobId]); // eslint-disable-line react-hooks/exhaustive-deps

  const stageIndex = STAGES.findIndex((s) => s.key === currentStage);

  return (
    <div>
      {/* Connection indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: connected ? 'var(--status-completed)' : 'var(--text-muted)',
            display: 'inline-block',
            boxShadow: connected ? '0 0 6px var(--status-completed)' : 'none',
            animation: connected ? 'pulse-dot 1.4s ease-in-out infinite' : 'none',
          }}
        />
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {connected ? 'Live' : 'Disconnected'}
        </span>
        <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: "'JetBrains Mono', monospace" }}>
          {Math.round(progress)}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="progress-bar-wrap" style={{ marginBottom: '1.5rem' }}>
        <div
          className="progress-bar-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Stage timeline */}
      <ul className="timeline">
        {STAGES.map((stage, idx) => {
          const isDone = stageIndex > idx || progress === 100;
          const isActive = stageIndex === idx && progress < 100;
          const isFailed = currentStage === 'job_failed';
          let cls = '';
          if (isFailed && isActive) cls = 'failed';
          else if (isDone) cls = 'done';
          else if (isActive) cls = 'active';

          return (
            <li key={stage.key} className={`timeline-item ${cls}`}>
              <span className="timeline-stage">{stage.label}</span>
            </li>
          );
        })}
      </ul>

      {/* Recent events log */}
      {events.length > 0 && (
        <div style={{ marginTop: '1.25rem' }}>
          <div className="section-label">Event Log</div>
          <div
            style={{
              background: 'var(--bg-base)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border)',
              padding: '0.6rem',
              maxHeight: '160px',
              overflowY: 'auto',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.72rem',
            }}
          >
            {events.map((ev, i) => (
              <div
                key={i}
                style={{
                  padding: '0.2rem 0',
                  color: ev.event === 'job_failed' ? 'var(--status-failed)' : ev.event === 'job_completed' ? 'var(--status-completed)' : 'var(--text-secondary)',
                  borderBottom: i < events.length - 1 ? '1px solid var(--border)' : 'none',
                }}
              >
                <span style={{ color: 'var(--text-muted)' }}>
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </span>
                {' '}
                <span style={{ color: 'var(--brand-400)' }}>[{ev.event}]</span>
                {' '}
                {ev.message}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveProgress;
