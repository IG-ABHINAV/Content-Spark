import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { dateLabel, itemKind, title } from '../data/packing.js';
import { weighDraft } from '../data/freight.js';
import './freight.css';

const ticks = Array.from({ length: 13 }, (_, i) => i * 15 - 90);
const clock = seconds => seconds < 60 ? seconds + 's' :
  Math.floor(seconds / 60) + 'm ' + String(seconds % 60).padStart(2, '0') + 's';

export function DraftScale({ text, platform }) {
  const reading = useMemo(() => weighDraft(text, platform), [text, platform]);
  const { label, limit, used, unit, words, characters, seconds, overflow } = reading;
  const angle = limit ? Math.min(1, used / limit) * 180 - 90 : -90;
  return (
    <section aria-label="Draft weight scale" className="cs-freight-scale" data-heavy={!!overflow}>
      {limit && (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 100 60" width="80" height="48">
          <path d="M3 51a47 47 0 0 1 94 0v5H3Z" fill="#302924" stroke="#bc8740" strokeWidth="3" />
          <path d="M10 50a40 40 0 0 1 80 0" fill="none" stroke="#ead19e" strokeWidth="2" />
          <path d="M78.3 21.7A40 40 0 0 1 90 50" fill="none" stroke="#ff8859" strokeWidth="5" />
          {ticks.map(a => <path key={a} transform={'rotate(' + a + ' 50 50)'}
            d={a % 45 ? 'M50 11v4' : 'M50 11v8'} stroke="#ffe3b0" strokeWidth="2" />)}
          <path className="cs-freight-needle" style={{ transform: 'rotate(' + angle + 'deg)' }}
            d="M47 50L50 17L53 50Z" fill="#ff8453" />
          <circle cx="50" cy="50" r="4" fill="#ffdb96" />
        </svg>
      )}
      <div>
        <strong>{label}{limit && <> · {used.toLocaleString()} / {limit.toLocaleString()} {unit}</>}</strong>
        <span>{characters.toLocaleString()} {characters === 1 ? 'character' : 'characters'} · {words.toLocaleString()} {words === 1 ? 'word' : 'words'} · ~{clock(seconds)} read</span>
        {limit && <span className="cs-freight-balance">
          {overflow ? overflow.toLocaleString() + ' over' :
            used === limit ? 'At limit' : (limit - used).toLocaleString() + ' left'} · Copy only
        </span>}
      </div>
    </section>
  );
}

export default function FreightManifest({ items, selection, onChange, format, fromWalk }) {
  const marked = new Set(selection);
  const rows = useMemo(() => items.map(item => {
    const body = item.description || item.content || '';
    return { body, size: Array.from(body).length };
  }), [items]);
  return (
    <section className="rw-manifest cs-freight-list" aria-label="Select content to export">
      <div className="rw-row">
        <h2>Freight manifest</h2>
        {items.length > 0 && <div className="rw-links">
          <button type="button" onClick={() => onChange(items.map((_, i) => i))}>Select all</button>
          <button type="button" onClick={() => onChange([])}>Clear selection</button>
        </div>}
      </div>
      {!items.length ? (
        <div className="rw-empty">
          <p>No content available to export.</p>
          <Link className="rw-button" to="/generator" state={fromWalk ? { fromWalk: true } : null}>Create a brief <ArrowRight size={16} /></Link>
        </div>
      ) : (
        <>
          <div className="cs-freight-tally" role="status">
            <strong>{selection.length} of {items.length} selected</strong>
            <span>{format.toUpperCase()} · {selection.reduce((n, i) => n + rows[i].size, 0).toLocaleString()} copy characters</span>
          </div>
          <div className="rw-items">
            {items.map((item, index) => (
              <label className="rw-item cs-freight-slip" key={index}>
                <input type="checkbox" checked={marked.has(index)}
                  onChange={e => onChange(e.target.checked ? [...selection, index] : selection.filter(i => i !== index))} />
                <span>
                  <strong dir="auto">{title(item)}</strong>
                  <small>{item.platform || 'N/A'} · {dateLabel(item)} · {itemKind(item)} {item.type === 'schedule' && (item.scheduledDate + ' ' + item.scheduledTime)}</small>
                  {rows[index].body && <small className="cs-freight-sample" dir="auto">{rows[index].body}</small>}
                </span>
                {marked.has(index) && <Check size={16} aria-hidden="true" />}
              </label>
            ))}
          </div>
          <p className="cs-freight-privacy">Post fields only. Private notes and internal IDs stay out of the file.</p>
        </>
      )}
    </section>
  );
}
