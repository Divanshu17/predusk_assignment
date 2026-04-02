import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { uploadDocuments } from '../api/client';

/* ─── Styles ─────────────────────────────────────────────────────────────────*/
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');

  :root {
    --bg:           #faf9f7;
    --surface:      #ffffff;
    --surface-warm: #fffbf5;
    --surface-deep: #fdf6ec;
    --border:       #e8e3dc;
    --border-warm:  #ddd5c8;
    --accent:       #d97706;
    --accent-dark:  #b45309;
    --accent-light: #fef3c7;
    --text-primary: #1c1917;
    --text-secondary:#78716c;
    --text-muted:   #a8a29e;
    --text-dim:     #c4b9b0;
    --radius:       14px;
    --radius-sm:    9px;
    --font:         'DM Sans', sans-serif;
    --transition:   0.15s ease;
    --shadow-sm:    0 1px 4px rgba(0,0,0,.06);
    --shadow-md:    0 4px 20px rgba(0,0,0,.08);
    --shadow-accent:0 4px 20px rgba(217,119,6,.18);
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text-primary); font-family: var(--font); min-height: 100vh; }

  /* ── Page wrapper ── */
  .up-page {
    max-width: 1100px;
    margin: 0 auto;
    padding: 2rem 2rem 5rem;
    animation: fadeUp 0.38s ease both;
  }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: none; }
  }

  /* ── Header ── */
  .up-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 2.25rem;
    padding-bottom: 1.5rem;
    border-bottom: 1.5px solid var(--border);
  }
  .up-eyebrow {
    font-size: 11.5px; font-weight: 600; letter-spacing: .13em;
    text-transform: uppercase; color: var(--accent); margin-bottom: 7px;
  }
  .up-title {
    font-size: 28px; font-weight: 800; color: var(--text-primary);
    font-family: 'Syne', sans-serif;
    letter-spacing: -.3px; line-height: 1.1;
  }
  .up-subtitle {
    font-size: 11.5px; color: var(--text-secondary); margin-top: 6px; line-height: 1.6;
  }

  /* ── Buttons ── */
  .btn {
    display: inline-flex; align-items: center; gap: 6px;
    font-family: var(--font); font-size: 11.5px; font-weight: 600;
    padding: 10px 20px; border-radius: var(--radius-sm);
    border: 1.5px solid var(--border); cursor: pointer; text-decoration: none;
    background: var(--surface); color: var(--text-secondary);
    transition: all var(--transition); white-space: nowrap;
  }
  .btn:hover { border-color: var(--accent); color: var(--accent); background: var(--surface-warm); }
  .btn:disabled { opacity: .4; cursor: not-allowed; }
  .btn-primary {
    background: var(--accent); color: #fff; border-color: var(--accent);
    box-shadow: var(--shadow-accent);
  }
  .btn-primary:hover {
    background: var(--accent-dark); border-color: var(--accent-dark); color: #fff;
    box-shadow: 0 6px 24px rgba(217,119,6,.28);
    transform: translateY(-1px);
  }
  .btn-ghost {
    background: transparent; color: var(--text-muted);
    border-color: transparent; padding: 10px 14px; font-size: 11px;
  }
  .btn-ghost:hover { color: var(--text-primary); border-color: var(--border); background: var(--surface); }

  /* ── Two-column layout ── */
  .up-body {
    display: grid;
    grid-template-columns: 1fr 340px;
    gap: 1.5rem;
    align-items: start;
  }
  @media (max-width: 820px) { .up-body { grid-template-columns: 1fr; } }

  /* ── Drop zone ── */
  .dropzone-wrap { display: flex; flex-direction: column; gap: 1.25rem; }

  .dropzone {
    border: 2px dashed var(--border-warm);
    border-radius: var(--radius);
    background: var(--surface);
    padding: 3.5rem 2rem;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 0.75rem;
    cursor: pointer;
    transition: all 0.2s ease;
    text-align: center;
    min-height: 240px;
    position: relative;
    overflow: hidden;
  }
  .dropzone::before {
    content: '';
    position: absolute; inset: 0;
    background: radial-gradient(ellipse at 50% 0%, rgba(217,119,6,.04) 0%, transparent 70%);
    pointer-events: none;
  }
  .dropzone:hover, .dropzone.active {
    border-color: var(--accent);
    background: var(--surface-warm);
    box-shadow: 0 0 0 4px rgba(217,119,6,.08), var(--shadow-md);
    transform: translateY(-1px);
  }
  .dropzone.active { border-style: solid; }

  .dz-icon-wrap {
    width: 64px; height: 64px; border-radius: 16px;
    background: var(--surface-deep); border: 1.5px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.75rem; transition: all 0.2s ease;
    box-shadow: var(--shadow-sm);
  }
  .dropzone:hover .dz-icon-wrap, .dropzone.active .dz-icon-wrap {
    background: var(--accent-light); border-color: #fcd34d;
    box-shadow: 0 4px 16px rgba(217,119,6,.18);
    transform: scale(1.06);
  }
  .dz-title {
    font-size: 11px; font-weight: 700; color: var(--text-primary); letter-spacing: -.1px;
    font-family: 'Syne', sans-serif;
  }
  .dz-sub {
    font-size: 11px; color: var(--text-muted); line-height: 1.6; max-width: 340px;
  }
  .dz-or {
    display: flex; align-items: center; gap: 10px;
    font-size: 11.5px; font-weight: 600; color: var(--text-dim); text-transform: uppercase;
    letter-spacing: .1em; margin: 4px 0;
  }
  .dz-or::before, .dz-or::after {
    content: ''; flex: 1; height: 1px; background: var(--border);
    max-width: 50px;
  }
  .dz-browse {
    display: inline-flex; align-items: center; gap: 5px;
    font-size: 11.5px; font-weight: 700; color: var(--accent);
    background: var(--accent-light); border: 1.5px solid #fcd34d;
    border-radius: 8px; padding: 7px 16px; transition: all var(--transition);
    cursor: pointer;
  }
  .dz-browse:hover { background: #fef9c3; border-color: var(--accent); box-shadow: var(--shadow-accent); }

  /* ── Format pills ── */
  .format-pills {
    display: flex; flex-wrap: wrap; gap: 6px;
    padding: 1rem 1.25rem;
    background: var(--surface); border: 1.5px solid var(--border);
    border-radius: var(--radius); box-shadow: var(--shadow-sm);
  }
  .format-pills-label {
    width: 100%; font-size: 11.5px; font-weight: 600; letter-spacing: .1em;
    text-transform: uppercase; color: var(--text-muted); margin-bottom: 4px;
  }
  .fpill {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 9px; border-radius: 6px; font-size: 11.5px; font-weight: 700;
    letter-spacing: .05em; text-transform: uppercase;
    background: var(--bg); border: 1px solid var(--border); color: var(--text-secondary);
    transition: all var(--transition);
  }
  .fpill:hover { background: var(--accent-light); border-color: #fcd34d; color: var(--accent); }
  .fpill-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--text-dim); }

  /* ── File list ── */
  .file-list-card {
    background: var(--surface); border: 1.5px solid var(--border);
    border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow-sm);
  }
  .file-list-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 14px; border-bottom: 1.5px solid var(--border);
    background: var(--bg);
  }
  .file-list-count {
    font-size: 11px; font-weight: 700; color: var(--text-secondary);
    letter-spacing: .05em; text-transform: uppercase;
  }
  .file-list-count span {
    display: inline-flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; border-radius: 50%; background: var(--accent);
    color: #fff; font-size: 11.5px; font-weight: 800; margin-right: 6px;
  }

  .file-item {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 16px; border-bottom: 1px solid #f0ebe4;
    transition: background var(--transition);
  }
  .file-item:last-child { border-bottom: none; }
  .file-item:hover { background: var(--surface-warm); }

  .file-icon {
    width: 34px; height: 34px; border-radius: 8px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    font-size: 11.5px; font-weight: 800; letter-spacing: -.5px;
    text-transform: uppercase; border: 1.5px solid var(--border);
  }
  .file-icon-pdf  { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
  .file-icon-doc  { background: #eff6ff; border-color: #bfdbfe; color: #1d4ed8; }
  .file-icon-img  { background: #f0fdf4; border-color: #bbf7d0; color: #15803d; }
  .file-icon-data { background: #fefce8; border-color: #fde68a; color: #b45309; }
  .file-icon-code { background: #f5f3ff; border-color: #ddd6fe; color: #6d28d9; }
  .file-icon-web  { background: #fff7ed; border-color: #fed7aa; color: #c2410c; }
  .file-icon-def  { background: var(--bg); border-color: var(--border); color: var(--text-muted); }

  .file-info { flex: 1; min-width: 0; }
  .file-name { font-size: 11.5px; font-weight: 600; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .file-size { font-size: 11.5px; color: var(--text-muted); margin-top: 1px; }

  .file-remove {
    width: 26px; height: 26px; border-radius: 6px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    background: transparent; border: 1px solid transparent;
    color: var(--text-dim); cursor: pointer; font-size: 11.5px;
    transition: all var(--transition); font-family: var(--font);
  }
  .file-remove:hover { background: #fee2e2; border-color: #fca5a5; color: #b91c1c; }

  .file-list-footer {
    display: flex; align-items: center; gap: 8px;
    padding: 10px 14px; border-top: 1.5px solid var(--border);
    background: var(--bg); justify-content: flex-end;
  }

  /* ── Sidebar ── */
  .sidebar { display: flex; flex-direction: column; gap: 1rem; }

  .info-card {
    background: var(--surface); border: 1.5px solid var(--border);
    border-radius: var(--radius); padding: 1.25rem;
    box-shadow: var(--shadow-sm); transition: all var(--transition);
  }
  .info-card:hover { border-color: var(--border-warm); box-shadow: var(--shadow-md); transform: translateY(-1px); }

  .info-card-icon {
    width: 38px; height: 38px; border-radius: 10px;
    background: var(--surface-deep); border: 1.5px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.1rem; margin-bottom: 10px; box-shadow: var(--shadow-sm);
  }
  .info-card-title {
    font-size: 11.5px; font-weight: 700; color: var(--text-primary);
    letter-spacing: -.15px; margin-bottom: 5px;
  }
  .info-card-body {
    font-size: 11px; color: var(--text-secondary); line-height: 1.65;
  }

  .limit-card {
    background: linear-gradient(135deg, var(--surface-deep) 0%, var(--accent-light) 100%);
    border: 1.5px solid #fcd34d;
    border-radius: var(--radius); padding: 1.25rem;
    box-shadow: var(--shadow-sm);
  }
  .limit-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 6px 0; border-bottom: 1px solid rgba(217,119,6,.12);
  }
  .limit-row:last-child { border-bottom: none; }
  .limit-label { font-size: 11px; font-weight: 500; color: var(--text-secondary); }
  .limit-value { font-size: 11px; font-weight: 700; color: var(--accent-dark); }

  /* ── Spinner ── */
  .spinner {
    display: inline-block; width: 14px; height: 14px;
    border: 2px solid rgba(255,255,255,.3); border-top-color: #fff;
    border-radius: 50%; animation: spin .6s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
`;

/* ─── Config ─────────────────────────────────────────────────────────────────*/
const ACCEPTED_TYPES: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'text/plain': ['.txt'],
  'text/csv': ['.csv'],
  'text/html': ['.html', '.htm'],
  'text/markdown': ['.md'],
  'application/json': ['.json'],
  'application/xml': ['.xml'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/msword': ['.doc'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
};

const FORMAT_PILLS = [
  'PDF', 'DOCX', 'DOC', 'TXT', 'CSV', 'JSON', 'XML', 'HTML', 'XLS', 'XLSX', 'PNG', 'JPG',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function getFileIconClass(file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (['pdf'].includes(ext)) return 'file-icon-pdf';
  if (['doc', 'docx', 'txt', 'md'].includes(ext)) return 'file-icon-doc';
  if (['png', 'jpg', 'jpeg'].includes(ext)) return 'file-icon-img';
  if (['csv', 'xls', 'xlsx'].includes(ext)) return 'file-icon-data';
  if (['json', 'xml'].includes(ext)) return 'file-icon-code';
  if (['html', 'htm'].includes(ext)) return 'file-icon-web';
  return 'file-icon-def';
}

function getFileLabel(file: File): string {
  return file.name.split('.').pop()?.toUpperCase().slice(0, 4) || '?';
}

/* ─── SVG Icons ─────────────────────────────────────────────────────────────*/
const IconUploadDrop = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="17 8 12 3 7 8"/>
    <line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
);
const IconSettings = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>
);
const IconFlash = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
);
const IconBroadcast = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12h4l3-9 5 18 3-9h5"/>
  </svg>
);
const IconEdit = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);
const IconExport = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const INFO_CARDS = [
  { icon: <IconFlash />, title: 'Async Processing', body: 'Files are queued in Celery and processed by background workers — the API never blocks.' },
  { icon: <IconBroadcast />, title: 'Live Progress', body: 'Server-Sent Events stream real-time stage updates from Redis Pub/Sub directly to your browser.' },
  { icon: <IconEdit />, title: 'Review & Edit', body: 'After processing, review and correct extracted fields before finalizing the record.' },
  { icon: <IconExport />, title: 'Export Anywhere', body: 'Download finalized records as JSON or CSV for use in downstream systems.' },
];

/* ─── Component ─────────────────────────────────────────────────────────────*/
const UploadPage: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const onDrop = useCallback((accepted: File[]) => {
    setFiles((prev) => {
      const names = new Set(prev.map((f) => f.name));
      return [...prev, ...accepted.filter((f) => !names.has(f.name))];
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    multiple: true,
    maxSize: 50 * 1024 * 1024,
    onDropRejected: (rejected) => {
      rejected.forEach(({ file, errors }) => {
        toast.error(`${file.name}: ${errors.map((e) => e.message).join(', ')}`);
      });
    },
  });

  const removeFile = (index: number) =>
    setFiles((prev) => prev.filter((_, i) => i !== index));

  const handleUpload = async () => {
    if (files.length === 0) { toast.error('Please select at least one file'); return; }
    setUploading(true);
    try {
      const resp = await uploadDocuments(files);
      toast.success(`${resp.jobs.length} job(s) queued successfully!`);
      setFiles([]);
      navigate('/');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <style>{css}</style>
      <div className="up-page">

        {/* ── Header ── */}
        <div className="up-header">
          <div>
            <div className="up-eyebrow">Document Processing</div>
            <h1 className="up-title">Upload Documents</h1>
            <p className="up-subtitle">
              Drop your files below — each is processed asynchronously by a background worker.
            </p>
          </div>
          <Link to="/" className="btn" id="back-to-dash-btn">← Dashboard</Link>
        </div>

        {/* ── Body ── */}
        <div className="up-body">

          {/* ── Left column ── */}
          <div className="dropzone-wrap">

            {/* Drop zone */}
            <div
              {...getRootProps()}
              className={`dropzone${isDragActive ? ' active' : ''}`}
              id="dropzone-area"
            >
              <input {...getInputProps()} id="file-input" />
              <div className="dz-icon-wrap">
                <IconUploadDrop />
              </div>
              <div className="dz-title">
                {isDragActive ? 'Release to add files' : 'Drag & drop your files here'}
              </div>
              {!isDragActive && (
                <>
                  <div className="dz-or"><span>or</span></div>
                  <div className="dz-browse">
                    ↑ Browse files
                  </div>
                </>
              )}
              <div className="dz-sub">Maximum file size: 50 MB per file</div>
            </div>

            {/* Format pills */}
            <div className="format-pills">
              <div className="format-pills-label">Supported formats</div>
              {FORMAT_PILLS.map((fmt) => (
                <span key={fmt} className="fpill">
                  <span className="fpill-dot" />
                  {fmt}
                </span>
              ))}
            </div>

            {/* File list */}
            {files.length > 0 && (
              <div className="file-list-card" id="file-list">
                <div className="file-list-header">
                  <div className="file-list-count">
                    <span>{files.length}</span>
                    file{files.length !== 1 ? 's' : ''} ready to upload
                  </div>
                  <button
                    id="clear-files-btn"
                    className="btn-ghost btn"
                    onClick={() => setFiles([])}
                    disabled={uploading}
                  >
                    Clear all
                  </button>
                </div>

                {files.map((file, idx) => (
                  <div key={`${file.name}-${idx}`} className="file-item">
                    <div className={`file-icon ${getFileIconClass(file)}`}>
                      {getFileLabel(file)}
                    </div>
                    <div className="file-info">
                      <div className="file-name" title={file.name}>{file.name}</div>
                      <div className="file-size">{formatBytes(file.size)}</div>
                    </div>
                    <button
                      className="file-remove"
                      onClick={(e) => { e.stopPropagation(); removeFile(idx); }}
                      title="Remove file"
                      id={`remove-file-${idx}`}
                    >
                      ✕
                    </button>
                  </div>
                ))}

                <div className="file-list-footer">
                  <button
                    id="upload-btn"
                    className="btn btn-primary"
                    onClick={handleUpload}
                    disabled={uploading}
                    style={{ minWidth: 160 }}
                  >
                    {uploading ? (
                      <><span className="spinner" /> Uploading…</>
                    ) : (
                      <>↑ Upload {files.length} file{files.length !== 1 ? 's' : ''}</>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── Sidebar ── */}
          <div className="sidebar">

            {/* Limits card */}
            <div className="limit-card">
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12, color: '#92400e', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span><IconSettings /></span> Upload Limits
              </div>
              {[
                { label: 'Max file size', value: '50 MB' },
                { label: 'Files per batch', value: 'Unlimited' },
                { label: 'Processing mode', value: 'Async (Celery)' },
                { label: 'Progress updates', value: 'Real-time SSE' },
              ].map(({ label, value }) => (
                <div key={label} className="limit-row">
                  <span className="limit-label">{label}</span>
                  <span className="limit-value">{value}</span>
                </div>
              ))}
            </div>

            {/* Info cards */}
            {INFO_CARDS.map((card) => (
              <div key={card.title} className="info-card">
                <div className="info-card-icon">{card.icon}</div>
                <div className="info-card-title">{card.title}</div>
                <div className="info-card-body">{card.body}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default UploadPage;