import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { fetchJobs, retryJob, getBulkExportCsvUrl } from '../api/client';
import type { JobListItem, ListParams } from '../types';
import ProgressBar from '../components/ProgressBar';

/* ─── Styles ─────────────────────────────────────────────────────────────────*/
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');

  :root {
    --bg:            #f8f7f4;
    --surface:       #ffffff;
    --surface-warm:  #fffcf7;
    --surface-deep:  #fdf6ec;
    --border:        #ece7df;
    --border-warm:   #ddd5c8;
    --accent:        #d97706;
    --accent-dark:   #b45309;
    --accent-light:  #fef3c7;
    --accent-glow:   rgba(217,119,6,.12);
    --text-primary:  #18160f;
    --text-secondary:#5c5751;
    --text-muted:    #a8a29e;
    --text-dim:      #ccc5bc;
    --green:         #059669;
    --blue:          #2563eb;
    --red:           #dc2626;
    --purple:        #7c3aed;
    --font:          'DM Sans', sans-serif;
    --font-display:  'Syne', sans-serif;
    --mono:          'JetBrains Mono', 'Fira Mono', monospace;
    --radius:        14px;
    --radius-sm:     9px;
    --radius-xs:     6px;
    --shadow-sm:     0 1px 3px rgba(0,0,0,.05), 0 1px 2px rgba(0,0,0,.04);
    --shadow-md:     0 4px 16px rgba(0,0,0,.07), 0 2px 6px rgba(0,0,0,.04);
    --shadow-accent: 0 4px 20px rgba(217,119,6,.2);
    --transition:    0.14s ease;
  }

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text-primary); font-family: var(--font); min-height: 100vh; -webkit-font-smoothing: antialiased; }

  /* ── Page wrapper ── */
  .dash {
    max-width: 1320px;
    margin: 0 auto;
    padding: 2.25rem 2rem 5rem;
    animation: fadeUp 0.4s ease both;
  }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }

  /* ── Header ── */
  .dash-header {
    display: flex; align-items: flex-end; justify-content: space-between;
    margin-bottom: 2rem; padding-bottom: 1.75rem;
    border-bottom: 1.5px solid var(--border);
    gap: 1rem; flex-wrap: wrap;
  }
  .dash-eyebrow {
    font-size: 11.5px; font-weight: 600; letter-spacing: .14em;
    text-transform: uppercase; color: var(--accent); margin-bottom: 8px;
    display: flex; align-items: center; gap: 7px;
  }
  .dash-eyebrow-line {
    display: inline-block; width: 20px; height: 1.5px; background: var(--accent); border-radius: 2px;
  }
  .dash-title {
    font-family: var(--font-display);
    font-size: 30px; font-weight: 800; color: var(--text-primary);
    letter-spacing: -.3px; line-height: 1.1;
  }
  .dash-subtitle {
    font-size: 11.5px; color: var(--text-muted); margin-top: 6px; font-weight: 400;
  }
  .dash-subtitle strong { color: var(--text-secondary); font-weight: 600; }
  .dash-actions { display: flex; gap: 8px; align-items: center; }

  /* ── Buttons ── */
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    font-family: var(--font); font-size: 11.5px; font-weight: 600;
    padding: 10px 20px; border-radius: var(--radius-sm);
    border: 1.5px solid var(--border); cursor: pointer; text-decoration: none;
    background: var(--surface); color: var(--text-secondary);
    transition: all var(--transition); white-space: nowrap; line-height: 1;
  }
  .btn:hover { border-color: var(--accent); color: var(--accent); background: var(--surface-warm); }
  .btn:disabled { opacity: .4; cursor: not-allowed; pointer-events: none; }
  .btn-primary {
    background: var(--accent); color: #fff; border-color: var(--accent);
    box-shadow: var(--shadow-accent);
  }
  .btn-primary:hover {
    background: var(--accent-dark); border-color: var(--accent-dark); color: #fff;
    box-shadow: 0 6px 24px rgba(217,119,6,.3); transform: translateY(-1px);
  }
  .btn-ghost { background: transparent; color: var(--text-muted); border-color: transparent; }
  .btn-ghost:hover { color: var(--text-primary); border-color: var(--border); background: var(--surface); }
  .btn-sm { padding: 7px 14px; font-size: 11.5px; border-radius: var(--radius-xs); }

  /* ── Stat grid ── */
  .stat-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 10px;
    margin-bottom: 2rem;
  }
  @media (max-width: 960px) { .stat-grid { grid-template-columns: repeat(3,1fr); } }
  @media (max-width: 560px) { .stat-grid { grid-template-columns: repeat(2,1fr); } }

  .stat-card {
    background: var(--surface);
    border: 1.5px solid var(--border);
    border-radius: var(--radius);
    padding: 16px;
    transition: all 0.18s ease;
    position: relative;
    overflow: hidden;
  }
  .stat-card::before {
    content: '';
    position: absolute; top: 0; left: 0; right: 0; height: 2px;
    background: var(--stat-color, var(--border));
    opacity: 0;
    transition: opacity 0.18s ease;
  }
  .stat-card[data-clickable="true"] { cursor: pointer; }
  .stat-card[data-clickable="true"]:hover {
    border-color: var(--stat-color, var(--accent));
    box-shadow: 0 4px 20px rgba(0,0,0,.06);
    transform: translateY(-2px);
  }
  .stat-card[data-clickable="true"]:hover::before { opacity: 1; }
  .stat-card[data-active="true"] {
    border-color: var(--stat-color, var(--accent));
    background: var(--surface-warm);
    box-shadow: 0 0 0 3px var(--accent-glow);
  }
  .stat-card[data-active="true"]::before { opacity: 1; }

  .stat-dot {
    width: 8px; height: 8px; border-radius: 50%;
    margin-bottom: 14px; background: var(--stat-color, var(--border));
  }
  .stat-label {
    font-size: 11.5px; font-weight: 600; letter-spacing: .09em;
    text-transform: uppercase; color: var(--text-muted); margin-bottom: 6px;
  }
  .stat-value {
    font-family: var(--font-display);
    font-size: 30px; font-weight: 800; line-height: 1;
    color: var(--stat-color, var(--text-primary));
  }

  /* ── Filters bar ── */
  .filters-bar {
    display: flex; gap: 8px; align-items: center;
    margin-bottom: 1.25rem; flex-wrap: wrap;
  }
  .search-wrap {
    position: relative; flex: 1; min-width: 180px; max-width: 300px;
  }
  .search-icon {
    position: absolute; left: 11px; top: 50%; transform: translateY(-50%);
    color: var(--text-dim); pointer-events: none;
    display: flex; align-items: center;
  }
  .input {
    width: 100%;
    background: var(--surface); border: 1.5px solid var(--border);
    color: var(--text-primary); font-family: var(--font); font-size: 11.5px;
    padding: 10px 14px; border-radius: var(--radius-sm); outline: none;
    transition: border-color var(--transition), box-shadow var(--transition);
  }
  .input-search { padding-left: 34px; }
  .input::placeholder { color: var(--text-dim); }
  .input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-glow); }
  select.input { cursor: pointer; }

  /* ── Table ── */
  .table-wrap {
    border: 1.5px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    background: var(--surface);
    box-shadow: var(--shadow-sm);
  }
  table { width: 100%; border-collapse: collapse; }

  thead tr { background: var(--bg); border-bottom: 1.5px solid var(--border); }
  th {
    padding: 12px 18px;
    font-size: 11.5px; letter-spacing: .09em; text-transform: uppercase;
    color: var(--text-muted); text-align: left; font-weight: 700;
    white-space: nowrap; user-select: none; cursor: default;
  }
  th[data-sortable="true"] { cursor: pointer; transition: color var(--transition); }
  th[data-sortable="true"]:hover { color: var(--accent); }

  tbody tr { border-bottom: 1px solid var(--border); transition: background var(--transition); }
  tbody tr:last-child { border-bottom: none; }
  tbody tr:hover { background: var(--surface-warm); }
  td { padding: 14px 18px; font-size: 11.5px; color: var(--text-primary); vertical-align: middle; }

  /* ── Table cell styles ── */
  .filename-cell { display: flex; align-items: center; gap: 10px; }
  .filename-icon {
    width: 32px; height: 32px; border-radius: 8px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    font-size: 10px; font-weight: 800; letter-spacing: 0;
    text-transform: uppercase; border: 1.5px solid var(--border);
    background: var(--bg); color: var(--text-muted);
    font-family: var(--mono);
  }
  .filename-icon-pdf  { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
  .filename-icon-doc  { background: #eff6ff; border-color: #bfdbfe; color: #1d4ed8; }
  .filename-icon-img  { background: #f0fdf4; border-color: #bbf7d0; color: #15803d; }
  .filename-icon-data { background: #fefce8; border-color: #fde68a; color: #b45309; }
  .filename-icon-code { background: #f5f3ff; border-color: #ddd6fe; color: #6d28d9; }
  .filename-icon-web  { background: #fff7ed; border-color: #fed7aa; color: #c2410c; }

  .filename-link {
    color: var(--text-primary); text-decoration: none; font-weight: 600;
    font-size: 11.5px; transition: color var(--transition); line-height: 1.3;
  }
  .filename-link:hover { color: var(--accent); }
  .finalized-dot {
    display: inline-block; width: 6px; height: 6px; border-radius: 50%;
    background: #7c3aed; margin-left: 6px; vertical-align: middle;
    box-shadow: 0 0 0 2px rgba(124,58,237,.2);
  }

  .file-tag {
    display: inline-block; padding: 3px 8px; border-radius: 5px;
    font-size: 11.5px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase;
    background: var(--bg); color: var(--text-secondary); border: 1.5px solid var(--border);
    font-family: var(--mono);
  }

  .pill { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 20px; font-size: 11.5px; font-weight: 700; letter-spacing: .03em; text-transform: capitalize; }
  .pill-dot { width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0; }
  .pill-queued     { color: #92400e; background: #fef3c7; border: 1.5px solid #fcd34d; }
  .pill-queued     .pill-dot { background: #f59e0b; }
  .pill-processing { color: #1e40af; background: #dbeafe; border: 1.5px solid #93c5fd; }
  .pill-processing .pill-dot { background: #3b82f6; animation: pulse-dot 1.4s ease-in-out infinite; }
  .pill-completed  { color: #065f46; background: #d1fae5; border: 1.5px solid #6ee7b7; }
  .pill-completed  .pill-dot { background: #10b981; }
  .pill-failed     { color: #991b1b; background: #fee2e2; border: 1.5px solid #fca5a5; }
  .pill-failed     .pill-dot { background: #ef4444; }
  .pill-finalized  { color: #4c1d95; background: #ede9fe; border: 1.5px solid #c4b5fd; }
  .pill-finalized  .pill-dot { background: #8b5cf6; }
  @keyframes pulse-dot { 0%,100%{opacity:1} 50%{opacity:.3} }

  .text-muted { color: var(--text-muted); }
  .text-sm    { font-size: 11.5px; }

  /* ── Progress bar cell ── */
  .progress-cell { min-width: 120px; }
  .progress-pct { font-size: 11.5px; font-weight: 600; color: var(--text-muted); margin-bottom: 5px; }

  /* ── Actions cell ── */
  .actions-cell { display: flex; gap: 6px; align-items: center; }
  .btn-view {
    padding: 5px 12px; font-size: 11.5px; font-weight: 600;
    background: var(--bg); color: var(--text-secondary);
    border: 1.5px solid var(--border); border-radius: var(--radius-xs);
    cursor: pointer; font-family: var(--font); text-decoration: none;
    display: inline-flex; align-items: center; gap: 4px;
    transition: all var(--transition);
  }
  .btn-view:hover { border-color: var(--accent); color: var(--accent); background: var(--surface-warm); }
  .btn-retry {
    padding: 5px 12px; font-size: 11.5px; font-weight: 600;
    background: #fef2f2; color: #b91c1c; border: 1.5px solid #fecaca;
    border-radius: var(--radius-xs); cursor: pointer; font-family: var(--font);
    display: inline-flex; align-items: center; gap: 4px;
    transition: all var(--transition);
  }
  .btn-retry:hover { background: #fee2e2; border-color: #f87171; }
  .btn-retry:disabled { opacity: .4; cursor: not-allowed; }

  /* ── Empty / loading ── */
  .loading-center {
    display: flex; align-items: center; justify-content: center; gap: 12px;
    padding: 5rem 0; color: var(--text-muted); font-size: 11.5px;
  }
  .empty-state {
    display: flex; flex-direction: column; align-items: center;
    padding: 5rem 2rem; text-align: center;
  }
  .empty-icon {
    width: 52px; height: 52px; border-radius: 14px;
    background: var(--bg); border: 1.5px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    color: var(--text-dim); margin-bottom: 1.25rem;
    box-shadow: var(--shadow-sm);
  }
  .empty-title { font-family: var(--font-display); font-size: 11.5px; font-weight: 700; color: var(--text-secondary); }
  .empty-sub { font-size: 11.5px; color: var(--text-muted); margin-top: 5px; }
  .text-brand { color: var(--accent); text-decoration: none; font-weight: 600; }
  .text-brand:hover { text-decoration: underline; }

  /* ── Pagination ── */
  .pagination {
    display: flex; align-items: center; gap: 8px;
    margin-top: 1.5rem; justify-content: flex-end;
  }
  .pagination-info { font-size: 11.5px; color: var(--text-muted); margin-right: auto; }
  .page-count { font-size: 11.5px; color: var(--text-muted); }

  /* ── Spinner ── */
  .spinner { display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(0,0,0,.08); border-top-color: var(--accent); border-radius: 50%; animation: spin .6s linear infinite; }
  .spinner-lg { width: 22px; height: 22px; border-width: 2.5px; }
  .spinner-white { border-color: rgba(255,255,255,.3); border-top-color: #fff; }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── Sort icons ── */
  .sort-icon { display: inline-flex; align-items: center; margin-left: 4px; opacity: .35; transition: opacity var(--transition); }
  .sort-icon.active { opacity: 1; color: var(--accent); }
`;

/* ─── Helpers ───────────────────────────────────────────────────────────────*/
const STATUSES = ['', 'queued', 'processing', 'completed', 'failed', 'finalized'];
const PAGE_SIZE = 15;

const STATUS_COLORS: Record<string, string> = {
  '': '#d97706', queued: '#f59e0b', processing: '#3b82f6',
  completed: '#10b981', failed: '#ef4444', finalized: '#8b5cf6',
};
const STATUS_TEXT_COLORS: Record<string, string> = {
  '': '#18160f', queued: '#92400e', processing: '#1e40af',
  completed: '#065f46', failed: '#991b1b', finalized: '#4c1d95',
};

function timeAgo(dateStr: string): string {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return `${Math.round(diff)}s ago`;
  if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)}h ago`;
  return `${Math.round(diff / 86400)}d ago`;
}

function formatBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(1)} MB`;
}

function getFileIconClass(fileType?: string): string {
  if (!fileType) return '';
  const t = fileType.toLowerCase();
  if (t === 'pdf') return 'filename-icon-pdf';
  if (['doc', 'docx', 'txt', 'md'].includes(t)) return 'filename-icon-doc';
  if (['png', 'jpg', 'jpeg'].includes(t)) return 'filename-icon-img';
  if (['csv', 'xls', 'xlsx'].includes(t)) return 'filename-icon-data';
  if (['json', 'xml'].includes(t)) return 'filename-icon-code';
  if (['html', 'htm'].includes(t)) return 'filename-icon-web';
  return '';
}

/* ─── SVG icons ──────────────────────────────────────────────────────────────*/
const IconSearch = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M9.5 9.5l2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
);
const IconUpload = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path d="M6.5 9V2M4 4.5l2.5-2.5L9 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M1 10.5h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
  </svg>
);
const IconDownload = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <path d="M6.5 1v7M4 5.5l2.5 2.5L9 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M1 10h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
  </svg>
);
const IconRetry = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M1.5 6A4.5 4.5 0 0110 3M10 3V1M10 3H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M10.5 6A4.5 4.5 0 012 9M2 9v2M2 9h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconView = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M7 3h3v3M10 3L6.5 6.5M5 2H2v8h8V7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconEmpty = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
    <rect x="3" y="2" width="13" height="17" rx="2" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M7 7h9M7 10.5h9M7 14h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
);
const IconArrowLeft = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M7.5 2L3.5 6l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconArrowRight = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
    <path d="M4.5 2L8.5 6l-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconSortNeutral = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
    <path d="M3 4l2-2 2 2M3 6l2 2 2-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconSortAsc = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
    <path d="M2 7l3-4 3 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const IconSortDesc = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
    <path d="M2 3l3 4 3-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

/* ─── Component ─────────────────────────────────────────────────────────────*/
const DashboardPage: React.FC = () => {
  const [jobs, setJobs] = useState<JobListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState<ListParams>({
    status: '', search: '', sort_by: 'created_at', sort_dir: 'desc', page: 1, page_size: PAGE_SIZE,
  });
  const [retrying, setRetrying] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [pollingIds, setPollingIds] = useState<Set<string>>(new Set());

  const load = useCallback(async (p: ListParams) => {
    try {
      const filtered = { ...p };
      if (!filtered.status) delete filtered.status;
      if (!filtered.search) delete filtered.search;
      const resp = await fetchJobs(filtered);
      setJobs(resp.items);
      setTotal(resp.total);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { setLoading(true); load(params); }, [params, load]);

  useEffect(() => {
    const active = jobs.filter((j) => j.status === 'queued' || j.status === 'processing');
    setPollingIds(new Set(active.map((j) => j.id)));
  }, [jobs]);

  useEffect(() => {
    if (pollingIds.size === 0) return;
    const interval = setInterval(() => load(params), 3000);
    return () => clearInterval(interval);
  }, [pollingIds, params, load]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setParams((p) => ({ ...p, search: searchInput, page: 1 }));
  };

  const handleSort = (col: string) => {
    setParams((p) => ({
      ...p, sort_by: col,
      sort_dir: p.sort_by === col && p.sort_dir === 'desc' ? 'asc' : 'desc',
    }));
  };

  const handleRetry = async (jobId: string, e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    setRetrying(jobId);
    try {
      await retryJob(jobId);
      toast.success('Job re-queued');
      load(params);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Retry failed');
    } finally {
      setRetrying(null);
    }
  };

  const counts = jobs.reduce(
    (acc, j) => { acc[j.status] = (acc[j.status] || 0) + 1; return acc; },
    {} as Record<string, number>
  );
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const SortIcon = ({ col }: { col: string }) => {
    if (params.sort_by !== col) return <span className="sort-icon"><IconSortNeutral /></span>;
    return <span className="sort-icon active">{params.sort_dir === 'asc' ? <IconSortAsc /> : <IconSortDesc />}</span>;
  };

  const statCards = [
    { label: 'Total',      value: total,                 key: '' },
    { label: 'Queued',     value: counts.queued  || 0,   key: 'queued' },
    { label: 'Processing', value: counts.processing || 0, key: 'processing' },
    { label: 'Completed',  value: counts.completed || 0, key: 'completed' },
    { label: 'Failed',     value: counts.failed  || 0,   key: 'failed' },
    { label: 'Finalized',  value: counts.finalized || 0, key: 'finalized' },
  ];

  return (
    <>
      <style>{css}</style>
      <div className="dash">

        {/* ── Header ── */}
        <div className="dash-header">
          <div>
            <div className="dash-eyebrow">
              <span className="dash-eyebrow-line" />
              Document Processing
            </div>
            <h1 className="dash-title">Jobs Dashboard</h1>
            <p className="dash-subtitle">
              <strong>{total}</strong> document{total !== 1 ? 's' : ''} in the pipeline
            </p>
          </div>
          <div className="dash-actions">
            <a href={getBulkExportCsvUrl()} download="bulk_export.csv" className="btn btn-sm" id="bulk-export-btn">
              <IconDownload /> Export CSV
            </a>
            <Link to="/upload" className="btn btn-primary btn-sm" id="upload-nav-btn">
              <IconUpload /> Upload
            </Link>
          </div>
        </div>

        {/* ── Stat cards ── */}
        <div className="stat-grid">
          {statCards.map((s) => (
            <div
              key={s.label}
              className="stat-card"
              data-clickable={s.key !== '' ? 'true' : 'false'}
              data-active={params.status === s.key && s.key !== '' ? 'true' : 'false'}
              style={{ '--stat-color': STATUS_COLORS[s.key] } as React.CSSProperties}
              onClick={() => { if (s.key !== '') setParams((p) => ({ ...p, status: s.key === params.status ? '' : s.key, page: 1 })); }}
            >
              <div className="stat-dot" />
              <div className="stat-label">{s.label}</div>
              <div className="stat-value" style={{ color: s.key ? STATUS_TEXT_COLORS[s.key] : 'var(--text-primary)' }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* ── Filters ── */}
        <form className="filters-bar" onSubmit={handleSearch}>
          <div className="search-wrap">
            <span className="search-icon"><IconSearch /></span>
            <input
              id="search-input"
              className="input input-search"
              placeholder="Search by filename…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-sm" id="search-btn">Search</button>
          <select
            id="status-filter"
            className="input"
            style={{ maxWidth: 160, fontSize: 13 }}
            value={params.status || ''}
            onChange={(e) => setParams((p) => ({ ...p, status: e.target.value, page: 1 }))}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All Statuses'}</option>
            ))}
          </select>
          {(params.search || params.status) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              id="clear-filters-btn"
              onClick={() => { setSearchInput(''); setParams((p) => ({ ...p, status: '', search: '', page: 1 })); }}
            >
              Clear filters
            </button>
          )}
        </form>

        {/* ── Table ── */}
        {loading ? (
          <div className="loading-center">
            <span className="spinner spinner-lg" />
            <span>Loading jobs…</span>
          </div>
        ) : jobs.length === 0 ? (
          <div className="table-wrap">
            <div className="empty-state">
              <div className="empty-icon"><IconEmpty /></div>
              <div className="empty-title">No jobs found</div>
              <p className="empty-sub">
                <Link to="/upload" className="text-brand">Upload documents</Link> to get started.
              </p>
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th data-sortable="true" onClick={() => handleSort('created_at')} id="sort-created" style={{ paddingLeft: 16 }}>
                    Filename <SortIcon col="created_at" />
                  </th>
                  <th>Type</th>
                  <th>Size</th>
                  <th data-sortable="true" onClick={() => handleSort('status')} id="sort-status">
                    Status <SortIcon col="status" />
                  </th>
                  <th data-sortable="true" onClick={() => handleSort('progress')} id="sort-progress">
                    Progress <SortIcon col="progress" />
                  </th>
                  <th data-sortable="true" onClick={() => handleSort('updated_at')} id="sort-updated">
                    Updated <SortIcon col="updated_at" />
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <div className="filename-cell">
                        <div className={`filename-icon ${getFileIconClass(job.document?.file_type)}`}>
                          {(job.document?.file_type || '?').slice(0, 3).toUpperCase()}
                        </div>
                        <div>
                          <Link to={`/jobs/${job.id}`} className="filename-link" id={`job-link-${job.id}`}>
                            {job.document?.original_filename || '—'}
                          </Link>
                          {job.is_finalized === 1 && (
                            <span className="finalized-dot" title="Finalized" />
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="file-tag">{job.document?.file_type || '?'}</span>
                    </td>
                    <td className="text-muted text-sm">
                      {job.document ? formatBytes(job.document.file_size) : '—'}
                    </td>
                    <td>
                      <span className={`pill pill-${job.status}`}>
                        <span className="pill-dot" />
                        {job.status}
                      </span>
                    </td>
                    <td>
                      <div className="progress-cell">
                        <div className="progress-pct">{Math.round(job.progress)}%</div>
                        <ProgressBar value={job.progress} showLabel={false} />
                      </div>
                    </td>
                    <td className="text-muted text-sm">{timeAgo(job.updated_at)}</td>
                    <td>
                      <div className="actions-cell">
                        <Link to={`/jobs/${job.id}`} className="btn-view" id={`view-btn-${job.id}`}>
                          <IconView /> View
                        </Link>
                        {job.status === 'failed' && (
                          <button
                            id={`retry-btn-${job.id}`}
                            className="btn-retry"
                            onClick={(e) => handleRetry(job.id, e)}
                            disabled={retrying === job.id}
                          >
                            {retrying === job.id
                              ? <span className="spinner" style={{ borderTopColor: '#b91c1c', borderColor: 'rgba(185,28,28,.2)' }} />
                              : <><IconRetry /> Retry</>
                            }
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">{total} total records</span>
            <button
              className="btn btn-sm"
              id="prev-page-btn"
              disabled={(params.page || 1) <= 1}
              onClick={() => setParams((p) => ({ ...p, page: (p.page || 1) - 1 }))}
            >
              <IconArrowLeft /> Prev
            </button>
            <span className="page-count">
              {params.page} / {totalPages}
            </span>
            <button
              className="btn btn-sm"
              id="next-page-btn"
              disabled={(params.page || 1) >= totalPages}
              onClick={() => setParams((p) => ({ ...p, page: (p.page || 1) + 1 }))}
            >
              Next <IconArrowRight />
            </button>
          </div>
        )}

      </div>
    </>
  );
};

export default DashboardPage;