import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  fetchJob,
  finalizeJob,
  getExportCsvUrl,
  getExportJsonUrl,
  retryJob,
  updateReview,
} from '../api/client';
import type { Job, ProcessedResult, ProgressEvent } from '../types';
import StatusBadge from '../components/StatusBadge';
import ProgressBar from '../components/ProgressBar';
import LiveProgress from '../components/LiveProgress';

/* ─── Styles ─────────────────────────────────────────────────────────────────*/
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');

  :root {
    --bg:            #faf9f7;
    --surface:       #ffffff;
    --surface-warm:  #fffbf5;
    --surface-deep:  #fdf6ec;
    --border:        #e8e3dc;
    --border-warm:   #ddd5c8;
    --accent:        #d97706;
    --accent-dark:   #b45309;
    --accent-light:  #fef3c7;
    --text-primary:  #1c1917;
    --text-secondary:#57534e;
    --text-muted:    #a8a29e;
    --text-dim:      #c4b9b0;
    --red:           #b91c1c;
    --red-bg:        #fef2f2;
    --red-border:    #fecaca;
    --green:         #065f46;
    --green-bg:      #d1fae5;
    --green-border:  #6ee7b7;
    --green-dark:    #047857;
    --purple:        #4c1d95;
    --purple-bg:     #ede9fe;
    --purple-border: #c4b5fd;
    --font:          'DM Sans', sans-serif;
    --mono:          'JetBrains Mono', 'Fira Mono', monospace;
    --radius:        14px;
    --radius-sm:     9px;
    --shadow-sm:     0 1px 4px rgba(0,0,0,.05);
    --shadow-md:     0 4px 20px rgba(0,0,0,.08);
    --shadow-accent: 0 4px 20px rgba(217,119,6,.22);
    --shadow-green:  0 4px 20px rgba(6,95,70,.18);
    --transition:    0.15s ease;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text-primary); font-family: var(--font); min-height: 100vh; }

  .detail-page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 2rem 2rem 5rem;
    animation: fadeUp .4s ease both;
  }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }

  /* ── Breadcrumb ── */
  .breadcrumb {
    display: flex; align-items: center; gap: 6px;
    margin-bottom: 1.5rem; font-size: 11px;
  }
  .breadcrumb a { color: var(--text-muted); text-decoration: none; font-weight: 500; transition: color var(--transition); }
  .breadcrumb a:hover { color: var(--accent); }
  .breadcrumb-sep { color: var(--text-dim); }
  .breadcrumb-current { color: var(--text-secondary); font-weight: 600; max-width: 320px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  /* ── Page header ── */
  .detail-header {
    display: flex; align-items: flex-start; justify-content: space-between;
    margin-bottom: 2rem; padding-bottom: 1.5rem;
    border-bottom: 1.5px solid var(--border);
    gap: 1.5rem; flex-wrap: wrap;
  }
  .detail-eyebrow {
    font-size: 11.5px; font-weight: 600; letter-spacing: .13em;
    text-transform: uppercase; color: var(--accent); margin-bottom: 7px;
  }
  .detail-filename {
    font-size: 28px; font-weight: 800; color: var(--text-primary);
    font-family: 'Syne', sans-serif;
    letter-spacing: -.2px; line-height: 1.2;
  }
  .detail-badges {
    display: flex; gap: 7px; align-items: center; margin-top: 10px; flex-wrap: wrap;
  }

  /* ── Badges / pills ── */
  .pill { display: inline-block; padding: 5px 11px; border-radius: 20px; font-size: 11.5px; font-weight: 700; letter-spacing: .04em; text-transform: capitalize; }
  .pill-queued     { color: #92400e; background: #fef3c7; border: 1.5px solid #fcd34d; }
  .pill-processing { color: #1e40af; background: #dbeafe; border: 1.5px solid #93c5fd; }
  .pill-completed  { color: #065f46; background: #d1fae5; border: 1.5px solid #6ee7b7; }
  .pill-failed     { color: #991b1b; background: #fee2e2; border: 1.5px solid #fca5a5; }
  .pill-finalized  { color: var(--purple); background: var(--purple-bg); border: 1.5px solid var(--purple-border); }

  .badge-finalized {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 5px 11px; border-radius: 20px;
    font-size: 11.5px; font-weight: 700;
    color: var(--purple); background: var(--purple-bg); border: 1.5px solid var(--purple-border);
  }
  .badge-finalized-dot {
    width: 6px; height: 6px; border-radius: 50%; background: var(--purple); flex-shrink: 0;
  }
  .badge-retry {
    display: inline-block; padding: 5px 11px; border-radius: 20px;
    font-size: 11.5px; font-weight: 700;
    color: #92400e; background: #fef3c7; border: 1.5px solid #fcd34d;
  }
  .locked-label {
    font-size: 11.5px; font-weight: 700; color: var(--purple);
    background: var(--purple-bg); border: 1.5px solid var(--purple-border);
    border-radius: 20px; padding: 3px 10px;
  }

  /* ── Buttons ── */
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 7px;
    font-family: var(--font); font-size: 11.5px; font-weight: 600;
    padding: 10px 20px; border-radius: var(--radius-sm);
    border: 1.5px solid var(--border); cursor: pointer; text-decoration: none;
    background: var(--surface); color: var(--text-secondary);
    transition: all var(--transition); white-space: nowrap;
  }
  .btn:hover { border-color: var(--accent); color: var(--accent); background: var(--surface-warm); }
  .btn:disabled { opacity: .4; cursor: not-allowed; pointer-events: none; }
  .btn-primary { background: var(--accent); color: #fff; border-color: var(--accent); box-shadow: var(--shadow-accent); }
  .btn-primary:hover { background: var(--accent-dark); border-color: var(--accent-dark); color: #fff; box-shadow: 0 6px 28px rgba(217,119,6,.32); transform: translateY(-1px); }
  .btn-ghost { background: transparent; color: var(--text-muted); border-color: transparent; }
  .btn-ghost:hover { color: var(--text-primary); background: var(--surface); border-color: var(--border); }
  .btn-sm { padding: 7px 14px; font-size: 11px; }
  .btn-icon {
    width: 32px; height: 32px; padding: 0; border-radius: 8px;
    font-size: 11.5px;
  }
  .w-full { width: 100%; }

  /* ── MAIN ACTIONS — prominent ── */
  .action-finalize {
    width: 100%;
    padding: 14px 22px;
    font-size: 11.5px;
    font-weight: 800;
    letter-spacing: -.1px;
    background: linear-gradient(135deg, #059669 0%, #047857 100%);
    color: #fff;
    border: none;
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-family: var(--font);
    box-shadow: var(--shadow-green), inset 0 1px 0 rgba(255,255,255,.15);
    transition: all var(--transition);
    display: flex; align-items: center; justify-content: center; gap: 8px;
    position: relative;
    overflow: hidden;
  }
  .action-finalize::before {
    content: '';
    position: absolute; inset: 0;
    background: linear-gradient(135deg, rgba(255,255,255,.1) 0%, transparent 60%);
    pointer-events: none;
  }
  .action-finalize:hover {
    background: linear-gradient(135deg, #047857 0%, #065f46 100%);
    box-shadow: 0 8px 32px rgba(6,95,70,.28), inset 0 1px 0 rgba(255,255,255,.15);
    transform: translateY(-2px);
  }
  .action-finalize:disabled { opacity: .5; cursor: not-allowed; transform: none; }

  .action-retry {
    width: 100%;
    padding: 14px 22px;
    font-size: 11.5px;
    font-weight: 800;
    background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
    color: #fff;
    border: none;
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-family: var(--font);
    box-shadow: 0 4px 20px rgba(185,28,28,.2), inset 0 1px 0 rgba(255,255,255,.12);
    transition: all var(--transition);
    display: flex; align-items: center; justify-content: center; gap: 8px;
    position: relative; overflow: hidden;
  }
  .action-retry::before {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(135deg, rgba(255,255,255,.08) 0%, transparent 60%);
    pointer-events: none;
  }
  .action-retry:hover {
    background: linear-gradient(135deg, #b91c1c 0%, #991b1b 100%);
    box-shadow: 0 8px 32px rgba(185,28,28,.3), inset 0 1px 0 rgba(255,255,255,.12);
    transform: translateY(-2px);
  }
  .action-retry:disabled { opacity: .5; cursor: not-allowed; transform: none; }

  .action-export-row {
    display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
  }
  .action-export {
    padding: 11px 16px;
    font-size: 11.5px; font-weight: 700;
    background: var(--surface-deep);
    color: var(--accent-dark);
    border: 1.5px solid #fcd34d;
    border-radius: var(--radius-sm);
    cursor: pointer; font-family: var(--font);
    transition: all var(--transition);
    display: flex; align-items: center; justify-content: center; gap: 6px;
    text-decoration: none;
  }
  .action-export:hover {
    background: var(--accent-light);
    border-color: var(--accent);
    box-shadow: var(--shadow-accent);
    transform: translateY(-1px);
  }

  /* ── Action card ── */
  .action-card {
    background: var(--surface);
    border: 1.5px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    box-shadow: var(--shadow-sm);
  }
  .action-card-header {
    padding: 10px 14px;
    background: var(--bg);
    border-bottom: 1.5px solid var(--border);
    font-size: 11.5px; font-weight: 700; letter-spacing: .1em;
    text-transform: uppercase; color: var(--text-muted);
  }
  .action-card-body {
    padding: 14px 16px;
    display: flex; flex-direction: column; gap: 8px;
  }

  /* ── Finalized export banner ── */
  .export-banner {
    background: linear-gradient(135deg, var(--surface-deep) 0%, var(--accent-light) 100%);
    border: 1.5px solid #fcd34d;
    border-radius: var(--radius);
    padding: 14px 16px;
    display: flex; align-items: center; justify-content: space-between;
    gap: 12px; flex-wrap: wrap;
  }
  .export-banner-left { display: flex; align-items: center; gap: 10px; }
  .export-banner-icon {
    width: 36px; height: 36px; border-radius: 9px;
    background: var(--accent); display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; box-shadow: var(--shadow-accent);
  }
  .export-banner-title { font-size: 11.5px; font-weight: 700; color: #92400e; }
  .export-banner-sub   { font-size: 11.5px; color: #b45309; margin-top: 2px; }
  .export-banner-btns  { display: flex; gap: 7px; }

  /* ── Layout grid ── */
  .detail-grid {
    display: grid;
    grid-template-columns: 1fr 296px;
    gap: 1.5rem;
    align-items: start;
  }
  @media (max-width: 860px) { .detail-grid { grid-template-columns: 1fr; } }

  /* ── Cards ── */
  .card {
    background: var(--surface); border: 1.5px solid var(--border);
    border-radius: var(--radius); overflow: hidden;
    box-shadow: var(--shadow-sm); transition: border-color var(--transition);
  }
  .card + .card { margin-top: 1rem; }
  .card-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 14px;
    background: var(--bg); border-bottom: 1.5px solid var(--border);
  }
  .card-title {
    font-size: 11.5px; font-weight: 700; letter-spacing: .1em;
    text-transform: uppercase; color: var(--text-muted);
  }
  .card-body { padding: 1.25rem 1.5rem; }

  /* ── Progress card ── */
  .progress-row {
    display: flex; justify-content: space-between;
    font-size: 11.5px; color: var(--text-muted); margin-bottom: 10px;
  }
  .progress-stage { margin-top: 10px; font-size: 11px; color: var(--text-muted); }
  .progress-stage strong { color: var(--accent); font-weight: 600; }

  /* ── Error banner ── */
  .error-banner {
    background: var(--red-bg); border: 1.5px solid var(--red-border);
    border-radius: var(--radius-sm); padding: 1rem 1.25rem;
    margin-bottom: 1rem; font-size: 11.5px; color: var(--red);
    display: flex; gap: 10px; align-items: flex-start;
  }
  .error-label { display: block; font-weight: 700; font-size: 11.5px; margin-bottom: 3px; }

  /* ── Result editor ── */
  .detail-field { margin-bottom: 1rem; }
  .detail-field:last-child { margin-bottom: 0; }
  .detail-field label {
    display: block; font-size: 11.5px; font-weight: 700; letter-spacing: .08em;
    text-transform: uppercase; color: var(--text-muted); margin-bottom: 6px;
  }
  .input {
    width: 100%; background: var(--bg); border: 1.5px solid var(--border);
    color: var(--text-primary); font-family: var(--font); font-size: 11.5px;
    padding: 10px 14px; border-radius: var(--radius-sm); outline: none;
    transition: border-color var(--transition), box-shadow var(--transition);
  }
  .input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(217,119,6,.1); }
  .input[readonly] { background: var(--surface-warm); color: var(--text-secondary); cursor: default; }
  .input::placeholder { color: var(--text-dim); }
  textarea.input { resize: vertical; min-height: 90px; line-height: 1.6; }

  .field-value {
    font-size: 11.5px; color: var(--text-secondary);
    background: var(--bg); border: 1.5px solid var(--border);
    border-radius: var(--radius-sm); padding: 10px 14px;
  }
  .field-value.mono { font-family: var(--mono); font-size: 11px; }

  .section-divider {
    height: 1px; background: var(--border); margin: 1.25rem 0;
  }
  .section-label {
    font-size: 11.5px; font-weight: 700; letter-spacing: .1em;
    text-transform: uppercase; color: var(--text-dim); margin-bottom: 1rem;
  }

  /* ── Keywords ── */
  .keyword-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .keyword-chip {
    display: inline-block; padding: 5px 11px; border-radius: 20px;
    font-size: 11.5px; font-weight: 700;
    background: var(--accent-light); color: #92400e; border: 1.5px solid #fcd34d;
  }

  /* ── Sidebar metadata ── */
  .meta-row { padding: 8px 0; border-bottom: 1px solid #f0ebe4; }
  .meta-row:last-child { border-bottom: none; padding-bottom: 0; }
  .meta-row:first-child { padding-top: 0; }
  .meta-label { font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--text-muted); margin-bottom: 3px; }
  .meta-value { font-size: 11px; color: var(--text-secondary); word-break: break-all; line-height: 1.4; }
  .meta-value.mono { font-family: var(--mono); font-size: 11.5px; }

  /* ── Loading / empty ── */
  .loading-center { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 5rem; color: var(--text-muted); font-size: 11.5px; }
  .empty-state { display: flex; flex-direction: column; align-items: center; padding: 4rem 2rem; text-align: center; }
  .empty-state-title { font-size: 11.5px; font-weight: 600; color: var(--text-secondary); margin-top: 1rem; }

  /* ── Spinner ── */
  .spinner { display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.35); border-top-color: #fff; border-radius: 50%; animation: spin .65s linear infinite; }
  .spinner-dark { border-color: rgba(0,0,0,.1); border-top-color: var(--accent); }
  .spinner-lg { width: 22px; height: 22px; border-width: 2.5px; }
  @keyframes spin { to { transform: rotate(360deg); } }
`;

/* ─── Helpers ───────────────────────────────────────────────────────────────*/
function formatBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(1)} MB`;
}
function formatDate(d: string | null): string {
  if (!d) return '—';
  return new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

/* ─── SVG icons (no emojis) ─────────────────────────────────────────────────*/
const IconCheck = () => (
  <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
    <path d="M2.5 7.5l3.5 3.5 6.5-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconRetry = () => (
  <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
    <path d="M2 7.5A5.5 5.5 0 0112.5 4M12.5 4V1.5M12.5 4H10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M13 7.5A5.5 5.5 0 012.5 11M2.5 11v2.5M2.5 11H5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconDownload = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path d="M6.5 1v7M3.5 5.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M1 10h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
  </svg>
);
const IconSave = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path d="M2 2h7l2 2v7a1 1 0 01-1 1H2a1 1 0 01-1-1V3a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
    <path d="M4 2v3h5V2M4 8h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconArrowLeft = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path d="M8 2L4 6.5 8 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconLock = () => (
  <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
    <rect x="1.5" y="4.5" width="8" height="6" rx="1" stroke="currentColor" strokeWidth="1.2"/>
    <path d="M3 4.5V3a2.5 2.5 0 015 0v1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
  </svg>
);
const IconDoc = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M2 2a1 1 0 011-1h5l3 3v8a1 1 0 01-1 1H3a1 1 0 01-1-1V2z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
    <path d="M8 1v3h3M4 7h6M4 9.5h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
  </svg>
);

/* ─── ResultEditor ──────────────────────────────────────────────────────────*/
const ResultEditor: React.FC<{
  result: ProcessedResult;
  onChange: (updated: ProcessedResult) => void;
  readOnly: boolean;
}> = ({ result, onChange, readOnly }) => {
  const [localResult, setLocalResult] = useState<ProcessedResult>({ ...result });

  useEffect(() => { setLocalResult({ ...result }); }, [result]);

  const handleChange = (key: string, value: string) => {
    const updated = { ...localResult, [key]: value };
    setLocalResult(updated);
    onChange(updated);
  };

  const handleKeywordChange = (raw: string) => {
    const keywords = raw.split(',').map((k) => k.trim()).filter(Boolean);
    const updated = { ...localResult, extracted_keywords: keywords };
    setLocalResult(updated);
    onChange(updated);
  };

  const editableStringFields: Array<keyof ProcessedResult> = ['title', 'category', 'summary'];

  return (
    <div>
      {editableStringFields.map((key) => (
        <div className="detail-field" key={key}>
          <label htmlFor={`field-${key}`}>{String(key).replace(/_/g, ' ')}</label>
          {key === 'summary' ? (
            <textarea
              id={`field-${key}`}
              className="input"
              value={String(localResult[key] ?? '')}
              onChange={(e) => handleChange(key as string, e.target.value)}
              readOnly={readOnly}
            />
          ) : (
            <input
              id={`field-${key}`}
              className="input"
              value={String(localResult[key] ?? '')}
              onChange={(e) => handleChange(key as string, e.target.value)}
              readOnly={readOnly}
            />
          )}
        </div>
      ))}

      <div className="detail-field">
        <label htmlFor="field-keywords">Extracted Keywords</label>
        <input
          id="field-keywords"
          className="input"
          placeholder="comma-separated keywords"
          value={(localResult.extracted_keywords || []).join(', ')}
          onChange={(e) => handleKeywordChange(e.target.value)}
          readOnly={readOnly}
        />
        {(localResult.extracted_keywords || []).length > 0 && (
          <div className="keyword-list">
            {(localResult.extracted_keywords || []).map((kw) => (
              <span key={kw} className="keyword-chip">{kw}</span>
            ))}
          </div>
        )}
      </div>

      <div className="section-divider" />
      <div className="section-label">Computed Fields</div>

      {(['file_type', 'file_size_kb', 'word_count_estimate', 'character_count', 'processed_at'] as Array<keyof ProcessedResult>).map(
        (key) =>
          localResult[key] !== undefined ? (
            <div className="detail-field" key={key}>
              <label>{String(key).replace(/_/g, ' ')}</label>
              <div className={`field-value${key === 'processed_at' ? ' mono' : ''}`}>
                {String(localResult[key])}
              </div>
            </div>
          ) : null
      )}
    </div>
  );
};

/* ─── JobDetailPage ─────────────────────────────────────────────────────────*/
const JobDetailPage: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [editedResult, setEditedResult] = useState<ProcessedResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = async () => {
    if (!jobId) return;
    try {
      const j = await fetchJob(jobId);
      setJob(j);
      if (j.reviewed_result) setEditedResult({ ...j.reviewed_result });
      else if (j.result) setEditedResult({ ...j.result });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load job');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [jobId]); // eslint-disable-line

  useEffect(() => {
    if (!job) return;
    if (job.status === 'queued' || job.status === 'processing') {
      pollRef.current = setInterval(load, 4000);
    } else {
      if (pollRef.current) clearInterval(pollRef.current);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [job?.status]); // eslint-disable-line

  const handleProgressUpdate = (ev: ProgressEvent) => {
    setJob((prev) =>
      prev
        ? {
            ...prev,
            progress: ev.progress,
            current_stage: ev.stage,
            status:
              ev.event === 'job_failed' ? 'failed'
              : ev.event === 'job_completed' ? 'completed'
              : prev.status,
          }
        : prev
    );
    if (ev.event === 'job_completed' || ev.event === 'job_failed') {
      setTimeout(load, 600);
    }
  };

  const handleSaveReview = async () => {
    if (!jobId || !editedResult) return;
    setSaving(true);
    try {
      const updated = await updateReview(jobId, editedResult);
      setJob(updated);
      toast.success('Review saved');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    if (!jobId) return;
    setFinalizing(true);
    try {
      const updated = await finalizeJob(jobId, editedResult ?? undefined);
      setJob(updated);
      toast.success('Job finalized — ready for export');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Finalize failed');
    } finally {
      setFinalizing(false);
    }
  };

  const handleRetry = async () => {
    if (!jobId) return;
    setRetrying(true);
    try {
      const updated = await retryJob(jobId);
      setJob(updated);
      toast.success('Job re-queued');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Retry failed');
    } finally {
      setRetrying(false);
    }
  };

  /* ── Loading ── */
  if (loading) {
    return (
      <>
        <style>{css}</style>
        <div className="detail-page">
          <div className="loading-center">
            <span className="spinner spinner-dark spinner-lg" />
            <span>Loading job details…</span>
          </div>
        </div>
      </>
    );
  }

  /* ── Not found ── */
  if (!job) {
    return (
      <>
        <style>{css}</style>
        <div className="detail-page">
          <div className="empty-state">
            <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--bg)', border: '1.5px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)' }}>
              <IconDoc />
            </div>
            <div className="empty-state-title">Job not found</div>
            <Link to="/" className="btn btn-primary" style={{ marginTop: '1.25rem' }}>
              <IconArrowLeft /> Back to Dashboard
            </Link>
          </div>
        </div>
      </>
    );
  }

  const activeResult = job.reviewed_result || job.result;
  const isProcessing = job.status === 'processing' || job.status === 'queued';
  const isCompleted  = job.status === 'completed' || job.status === 'finalized';
  const isFinalized  = job.is_finalized === 1;
  const readOnly     = isFinalized;

  return (
    <>
      <style>{css}</style>
      <div className="detail-page">

        {/* Breadcrumb */}
        <div className="breadcrumb">
          <Link to="/">Dashboard</Link>
          <span className="breadcrumb-sep">›</span>
          <span className="breadcrumb-current">
            {job.document?.original_filename || job.id}
          </span>
        </div>

        {/* Page header */}
        <div className="detail-header">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="detail-eyebrow">Job Detail</div>
            <h1 className="detail-filename">
              {job.document?.original_filename || 'Document'}
            </h1>
            <div className="detail-badges">
              <span className={`pill pill-${job.status}`}>{job.status}</span>
              {isFinalized && (
                <span className="badge-finalized">
                  <span className="badge-finalized-dot" />
                  Finalized
                </span>
              )}
              {job.retry_count > 0 && (
                <span className="badge-retry">Retry #{job.retry_count}</span>
              )}
            </div>
          </div>

          {/* Export buttons in header (if finalized) */}
          {isFinalized && (
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <a href={getExportJsonUrl(job.id)} download className="btn btn-sm" id="export-json-btn">
                <IconDownload /> JSON
              </a>
              <a href={getExportCsvUrl(job.id)} download className="btn btn-sm" id="export-csv-btn">
                <IconDownload /> CSV
              </a>
            </div>
          )}
        </div>

        {/* Main grid */}
        <div className="detail-grid">

          {/* ── Left column ── */}
          <div>

            {/* Live progress */}
            {isProcessing && (
              <div className="card" style={{ marginBottom: '1rem' }}>
                <div className="card-header">
                  <span className="card-title">Live Progress</span>
                </div>
                <div className="card-body">
                  <LiveProgress
                    jobId={job.id}
                    initialProgress={job.progress}
                    onUpdate={handleProgressUpdate}
                  />
                </div>
              </div>
            )}

            {/* Static progress */}
            {!isProcessing && (
              <div className="card" style={{ marginBottom: '1rem' }}>
                <div className="card-header">
                  <span className="card-title">Processing Progress</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {Math.round(job.progress)}%
                  </span>
                </div>
                <div className="card-body">
                  <ProgressBar value={job.progress} showLabel={false} />
                  {job.current_stage && (
                    <div className="progress-stage">
                      Stage: <strong>{job.current_stage}</strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Error banner */}
            {job.status === 'failed' && job.error_message && (
              <div className="error-banner" style={{ marginBottom: '1rem' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
                  <circle cx="8" cy="8" r="7" stroke="#b91c1c" strokeWidth="1.5"/>
                  <path d="M8 4.5v4M8 10.5v1" stroke="#b91c1c" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <div>
                  <span className="error-label">Processing failed</span>
                  {job.error_message}
                </div>
              </div>
            )}

            {/* Result editor card */}
            {isCompleted && activeResult && editedResult ? (
              <div className="card">
                <div className="card-header">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="card-title">
                      {job.reviewed_result ? 'Reviewed Result' : 'Extracted Result'}
                    </span>
                    {isFinalized && (
                      <span className="locked-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <IconLock /> Locked
                      </span>
                    )}
                  </span>
                  {!isFinalized && (
                    <button
                      id="save-review-btn"
                      className="btn btn-sm"
                      onClick={handleSaveReview}
                      disabled={saving}
                    >
                      {saving
                        ? <span className="spinner spinner-dark" />
                        : <><IconSave /> Save review</>
                      }
                    </button>
                  )}
                </div>
                <div className="card-body">
                  <ResultEditor
                    result={editedResult}
                    onChange={setEditedResult}
                    readOnly={readOnly}
                  />
                </div>
              </div>
            ) : isCompleted && !activeResult ? (
              <div className="card">
                <div className="empty-state">
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--bg)', border: '1.5px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)' }}>
                    <IconDoc />
                  </div>
                  <div className="empty-state-title">No result yet</div>
                </div>
              </div>
            ) : null}
          </div>

          {/* ── Right sidebar ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* ── PRIMARY ACTIONS card ── */}
            <div className="action-card">
              <div className="action-card-header">Actions</div>
              <div className="action-card-body">

                {/* Retry */}
                {job.status === 'failed' && (
                  <button
                    id="retry-btn"
                    className="action-retry"
                    onClick={handleRetry}
                    disabled={retrying}
                  >
                    {retrying
                      ? <span className="spinner" />
                      : <><IconRetry /> Retry Processing</>
                    }
                  </button>
                )}

                {/* Finalize */}
                {isCompleted && !isFinalized && (
                  <button
                    id="finalize-btn"
                    className="action-finalize"
                    onClick={handleFinalize}
                    disabled={finalizing}
                  >
                    {finalizing
                      ? <span className="spinner" />
                      : <><IconCheck /> Finalize Document</>
                    }
                  </button>
                )}

                {/* Export (finalized) */}
                {isFinalized && (
                  <div className="action-export-row">
                    <a href={getExportJsonUrl(job.id)} download className="action-export" id="sidebar-export-json">
                      <IconDownload /> JSON
                    </a>
                    <a href={getExportCsvUrl(job.id)} download className="action-export" id="sidebar-export-csv">
                      <IconDownload /> CSV
                    </a>
                  </div>
                )}

                {/* Back */}
                <Link to="/" id="back-btn" className="btn btn-ghost w-full" style={{ justifyContent: 'center', marginTop: 2 }}>
                  <IconArrowLeft /> Back to Dashboard
                </Link>
              </div>
            </div>

            {/* Document info */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Document Info</span>
              </div>
              <div className="card-body" style={{ padding: '12px 16px' }}>
                {[
                  { label: 'Filename',  value: job.document?.original_filename },
                  { label: 'File Type', value: job.document?.file_type },
                  { label: 'File Size', value: job.document ? formatBytes(job.document.file_size) : '—' },
                  { label: 'Uploaded',  value: formatDate(job.document?.uploaded_at || null) },
                  { label: 'Job ID',    value: job.id.slice(0, 8) + '…', mono: true },
                  { label: 'Created',   value: formatDate(job.created_at) },
                  { label: 'Started',   value: formatDate(job.started_at) },
                  { label: 'Completed', value: formatDate(job.completed_at) },
                ].map(({ label, value, mono }) => (
                  <div className="meta-row" key={label}>
                    <div className="meta-label">{label}</div>
                    <div className={`meta-value${mono ? ' mono' : ''}`}>{value || '—'}</div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
};

export default JobDetailPage;