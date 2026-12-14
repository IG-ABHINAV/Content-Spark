import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Copy, Database, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { readCollection, writeSaved } from '../data/records';
import { requestDownload } from '../data/download';
import './Workstations.css';

const formats = [
  { id: 'json', name: 'JSON Data', hint: 'Structured data', icon: Database },
  { id: 'csv', name: 'CSV Spreadsheet', hint: 'Spreadsheet', icon: FileSpreadsheet },
  { id: 'txt', name: 'Plain Text', hint: 'Plain text', icon: FileText },
];

function csvField(value) {
  // Keep user text inside a single, non-formula cell.
  const text = String(value);
  const prefix = /^\s*[=+@-]/.test(text) ? "'" : '';
  return `"${prefix}${text.replace(/"/g, '""')}"`;
}

function readManifest() {
  const history = readCollection('contentHistory');
  const drafts = readCollection('savedDrafts');
  const count = readCollection('exportStats');
  return {
    items: [...history.value, ...drafts.value.map(item => ({ ...item, type: 'draft' }))],
    stats: count.value ?? { totalExports: 0, lastExport: null },
    warning: history.damaged || drafts.damaged || count.damaged,
  };
}

const title = item => item.topic || item.title || item.titles?.[0] || 'Untitled';
function dateLabel(item, time = false) {
  const date = item.createdAt || item.savedAt;
  if (!date) return 'No date';
  return time ? new Date(date).toLocaleString() : new Date(date).toLocaleDateString();
}

function exportFile(data, format) {
  if (format === 'csv') {
    const headers = ['Topic', 'Platform', 'Tone', 'Description', 'Hashtags', 'Created', 'Type'];
    const rows = data.map(item => [
      title(item), item.platform || '', item.tone || '', item.description || item.content || '',
      item.hashtags?.join('; ') || '', dateLabel(item),
      item.type === 'draft' ? 'Draft' : 'Generated',
    ]);
    return { content: [headers, ...rows].map(row => row.map(csvField).join(',')).join('\n'), mime: 'text/csv' };
  }
  if (format === 'txt') {
    const content = data.map(item =>
      `TOPIC: ${title(item)}
PLATFORM: ${item.platform || 'N/A'}
TONE: ${item.tone || 'N/A'}
TYPE: ${item.type === 'draft' ? 'Draft' : 'Generated'}

DESCRIPTION:
${item.description || item.content || 'N/A'}

HASHTAGS:
${item.hashtags?.join(' ') || 'N/A'}

CREATED: ${dateLabel(item, true)}

${'='.repeat(50)}

`
    ).join('');
    return { content, mime: 'text/plain' };
  }
  return { content: JSON.stringify(data, null, 2), mime: 'application/json' };
}

export default function Export() {
  const { colors } = useTheme();
  const { state } = useLocation();
  const [format, setFormat] = useState(() =>
    formats.find(item => item.id === state?.railwayExport?.format)?.id ?? 'json'
  );
  const [{ items, stats: initialStats, warning }] = useState(readManifest);
  const [selection, setSelection] = useState([]);
  const [stats, setStats] = useState(initialStats);
  const [message, setMessage] = useState('');
  const [manual, setManual] = useState('');

  function changeSelection(indices) {
    setMessage('');
    setManual('');
    setSelection(indices);
  }

  async function output(copy) {
    if (!selection.length) return;
    setManual('');
    let file;
    try {
      file = exportFile(selection.map(index => items[index]), format);
    } catch {
      setMessage('Could not prepare the file. Try a different format.');
      return;
    }
    if (copy) {
      try {
        await navigator.clipboard.writeText(file.content);
        setMessage('Copied to clipboard.');
      } catch {
        setManual(file.content);
        setMessage('Clipboard unavailable. Select the text below to copy it manually.');
      }
      return;
    }
    if (!requestDownload(file.content, file.mime, `content-export-${Date.now()}.${format}`)) {
      setManual(file.content);
      setMessage('Download unavailable. Copy the text below instead.');
      return;
    }
    const next = { totalExports: stats.totalExports + 1, lastExport: new Date().toISOString() };
    setStats(next);
    try {
      writeSaved('exportStats', next);
      setMessage(`${format.toUpperCase()} download requested. Check your downloads.`);
    } catch {
      setMessage('Download requested. This browser could not save the export count.');
    }
  }

  return (
    <div className={`rail-work rail-dispatch ${colors.background}`}>
      <header className="rw-heading">
        <h1>Export content</h1>
        <span className="rw-stamp">{items.length} available</span>
      </header>

      {warning && <p className="rw-note" role="status">Some saved data couldn’t be read as-is. Available items are shown; originals are unchanged.</p>}
      <fieldset className="rw-formats">
        <legend>Export format</legend>
        <div>
          {formats.map(({ id, name, hint, icon }) => {
            const Icon = icon;
            return (
            <button type="button" key={id} aria-pressed={format === id} aria-label={name}
              onClick={() => { setFormat(id); setMessage(''); setManual(''); }}>
              <Icon size={18} aria-hidden="true" />
              <strong>{id.toUpperCase()}</strong>
              <span>{hint}</span>
            </button>
            );
          })}
        </div>
      </fieldset>

      <section className="rw-manifest" aria-label="Select content to export">
        <div className="rw-row">
          <h2>Contents</h2>
          {items.length > 0 && <div className="rw-links">
            <button type="button" onClick={() => changeSelection(items.map((_, i) => i))}>Select all</button>
            <button type="button" onClick={() => changeSelection([])}>Clear selection</button>
          </div>}
        </div>
        {!items.length ? (
          <div className="rw-empty">
            <p>No content available to export.</p>
            <Link className="rw-button" to="/generator" state={state?.fromWalk ? { fromWalk: true } : null}>Create a brief <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <div className="rw-items">
            {items.map((item, index) => (
              <label className="rw-item" key={`${item.id}-${index}`}>
                <input type="checkbox" checked={selection.includes(index)}
                  onChange={event => changeSelection(event.target.checked
                    ? [...selection, index] : selection.filter(i => i !== index))} />
                <span>
                  <strong dir="auto">{title(item)}</strong>
                  <small>{item.platform || 'N/A'} · {dateLabel(item)} · {item.type === 'draft' ? 'Draft' : 'Generated'}</small>
                </span>
                {selection.includes(index) && <Check size={16} aria-hidden="true" />}
              </label>
            ))}
          </div>
        )}
      </section>
      <button type="button" className="rw-button rw-primary rw-download" disabled={!selection.length} onClick={() => output(false)}>
        <Download size={17} /> Export {selection.length} selected {selection.length === 1 ? 'item' : 'items'}
      </button>
      {selection.length > 0 && <button type="button" className="rw-button" onClick={() => output(true)}>
        <Copy size={16} /> Copy selected as {format.toUpperCase()}
      </button>}
      <p className="rw-note" role="status">{message}</p>
      {manual && <textarea readOnly rows={6} aria-label="Export text" dir="auto" value={manual}
        onFocus={event => event.currentTarget.select()} style={{ width: '100%' }} />}
      <p className="rw-note">
        Total exports: {stats.totalExports} · Last export: {stats.lastExport ? new Date(stats.lastExport).toLocaleDateString() : 'Never'}
      </p>
    </div>
  );
}
