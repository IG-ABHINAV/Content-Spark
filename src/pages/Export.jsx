import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Database, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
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
  return `"${prefix}${text.replaceAll('"', '""')}"`;
}

function exportFile(data, format) {
  if (format === 'csv') {
    const headers = ['Topic', 'Platform', 'Tone', 'Description', 'Hashtags', 'Created', 'Type'];
    const rows = data.map(item => [
      item.topic || '', item.platform || '', item.tone || '', item.description || '',
      item.hashtags?.join('; ') || '', new Date(item.createdAt || item.savedAt).toLocaleDateString(),
      item.type === 'draft' ? 'Draft' : 'Generated',
    ]);
    return { content: [headers, ...rows].map(row => row.map(csvField).join(',')).join('\n'), mime: 'text/csv' };
  }
  if (format === 'txt') {
    const content = data.map(item =>
      `TOPIC: ${item.topic || 'N/A'}
PLATFORM: ${item.platform || 'N/A'}
TONE: ${item.tone || 'N/A'}
TYPE: ${item.type === 'draft' ? 'Draft' : 'Generated'}

DESCRIPTION:
${item.description || 'N/A'}

HASHTAGS:
${item.hashtags?.join(' ') || 'N/A'}

CREATED: ${new Date(item.createdAt || item.savedAt).toLocaleString()}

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
  const [items, setItems] = useState([]);
  const [selection, setSelection] = useState([]);
  const [stats, setStats] = useState({ totalExports: 0, lastExport: null });
  const [message, setMessage] = useState('');

  useEffect(() => {
    try {
      const history = JSON.parse(localStorage.getItem('contentHistory') || '[]');
      const drafts = JSON.parse(localStorage.getItem('savedDrafts') || '[]');
      const savedStats = JSON.parse(localStorage.getItem('exportStats'));
      setItems([...history, ...drafts]);
      if (Number.isFinite(savedStats?.totalExports)) setStats(savedStats);
    } catch {
      setMessage('Could not open your saved items. Check browser storage.');
    }
  }, []);

  function changeSelection(indices) {
    setMessage('');
    setSelection(indices);
  }

  function download() {
    if (!selection.length) return;
    try {
      const { content, mime } = exportFile(selection.map(index => items[index]), format);
      const url = URL.createObjectURL(new Blob([content], { type: mime + ';charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `content-export-${Date.now()}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setMessage('Could not prepare the file. Try a different format.');
      return;
    }
    const next = { totalExports: stats.totalExports + 1, lastExport: new Date().toISOString() };
    setStats(next);
    try {
      localStorage.setItem('exportStats', JSON.stringify(next));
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

      <fieldset className="rw-formats">
        <legend>Export format</legend>
        <div>
          {formats.map(({ id, name, hint, icon }) => {
            const Icon = icon;
            return (
            <button type="button" key={id} aria-pressed={format === id} aria-label={name}
              onClick={() => { setFormat(id); setMessage(''); }}>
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
            <Link className="rw-button" to="/generator">Create a brief <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <div className="rw-items">
            {items.map((item, index) => (
              <label className="rw-item" key={`${item.id}-${index}`}>
                <input type="checkbox" checked={selection.includes(index)}
                  onChange={event => changeSelection(event.target.checked
                    ? [...selection, index] : selection.filter(i => i !== index))} />
                <span>
                  <strong dir="auto">{item.topic || item.title || 'Untitled'}</strong>
                  <small>{item.platform || 'N/A'} · {new Date(item.createdAt || item.savedAt).toLocaleDateString()} · {item.type === 'draft' ? 'Draft' : 'Generated'}</small>
                </span>
                {selection.includes(index) && <Check size={16} aria-hidden="true" />}
              </label>
            ))}
          </div>
        )}
      </section>
      <button type="button" className="rw-button rw-primary rw-download" disabled={!selection.length} onClick={download}>
        <Download size={17} /> Export {selection.length} selected {selection.length === 1 ? 'item' : 'items'}
      </button>
      <p className="rw-note" role="status">{message}</p>
      <p className="rw-note">
        Total exports: {stats.totalExports} · Last export: {stats.lastExport ? new Date(stats.lastExport).toLocaleDateString() : 'Never'}
      </p>
    </div>
  );
}
