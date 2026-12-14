import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Check, Copy, Split } from 'lucide-react';
import { readCollection } from '../data/records.js';
import { board, listen } from '../data/dispatch.js';
import { excerpt, fullCopy, resolvePair, variants, viewFor, windows } from '../data/switchyardProof.js';
import './switchyard-proof.css';

function Track({ track, options, row, other, select, frame, inDepot }) {
  const [visible, expand] = useState('');
  const context = row.key + ':' + frame.id;
  const expanded = visible === context;
  const [feedback, tell] = useState(null);
  const { state } = useLocation();
  const navigate = useNavigate();
  const whole = fullCopy(row);
  const clipped = useMemo(() => excerpt(whole, frame), [whole, frame]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(whole);
      tell({ whole, copied:true, message:'Full text copied.' });
    } catch {
      tell({ whole, manual:true, message:'Select the full text below to copy it.' });
    }
  }

  function resume() {
    const fresh = readCollection('savedDrafts');
    const live = fresh.value.find(item => item.id === row.item.id);
    if (!live || JSON.stringify(live) !== JSON.stringify(row.item)) {
      tell({ whole, message:'This draft changed. Refresh Depot before opening it.' });
      return;
    }
    if (!board(live, true)) {
      tell({ whole, message:'Could not open a ticket. Your original is unchanged.' });
      return;
    }
    navigate('/generator', { state:{ railwayDraft:live, fromWalk:!!state?.fromWalk } });
  }

  return (
    <article className="sy-proof__card" aria-label={'Track ' + track}>
      <label>
        <span className="sy-proof__letter">Track {track} · {row.live ? 'In the editor' : 'Saved on device'}</span>
        <select aria-label={'Source for track ' + track} value={row.key} onChange={e => select(e.target.value)}>
          {options.map(option => <option key={option.key} value={option.key}
            disabled={option.key === other?.key}>{option.label}</option>)}
        </select>
      </label>
      <div className="sy-proof__window">
        <p className="sy-proof__copy" dir="auto" data-folded={!expanded}
          style={{ '--sy-proof-lines':frame.lines }}>{expanded ? whole : clipped.text}</p>
        <button type="button" className="sy-proof__more" aria-expanded={expanded}
          onClick={() => expand(expanded ? '' : context)}>
          {expanded ? 'Show opening' : 'Full text'} · {whole.split(/\r\n?|\n/).length} lines
        </button>
      </div>
      <div className="sy-proof__tools">
        <button type="button" aria-label={'Copy full text from track ' + track} onClick={copy}>
          {feedback?.whole === whole && feedback.copied ? <Check size={15} /> : <Copy size={15} />} Copy {track}
        </button>
        {inDepot && <button type="button" onClick={resume} aria-label={'Open original draft for track ' + track}>Open original</button>}
      </div>
      <div role="status">{feedback?.whole === whole && <>
        <small>{feedback.message}</small>
        {feedback.manual && <textarea dir="auto" rows={5} readOnly value={whole}
          aria-label={'Full text for track ' + track} onFocus={e => e.target.select()} />}
      </>}</div>
    </article>
  );
}

function Bench({ drafts, current }) {
  const depot = Array.isArray(drafts);
  const { state } = useLocation();
  const [storage, update] = useState(() => depot ? null : readCollection('savedDrafts'));
  useEffect(() => {
    if (!depot) return listen(() => update(readCollection('savedDrafts')));
  }, [depot]);
  const [pair, setPair] = useState([]);
  const [channel, change] = useState('');
  const rows = useMemo(() => variants(current, drafts || storage?.value), [current, drafts, storage]);
  const picked = resolvePair(rows, pair[0], pair[1]);
  const [a,b] = picked;
  const frame = viewFor(channel || current?.platform || a?.item.platform);

  function choose(track,key) {
    setPair(track === 0 ? [key, b?.key] : [a?.key, key]);
  }

  return (
    <div className="sy-proof__bench">
      {storage?.damaged && <p role="status">Showing readable drafts only. Stored originals are unchanged.</p>}
      {!a ? <p>{depot ?
        <Link to="/generator" state={{ fromWalk:!!state?.fromWalk }}>Write your first draft</Link> :
        'Add a topic or write a draft above to preview the opening.'}</p> : <>
        <div className="sy-proof__bar">
          <label>Platform preview
            <select value={frame.id} onChange={e => change(e.target.value)}>
              {windows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </label>
          {b && <button type="button" onClick={() => setPair([b.key,a.key])}>
            <ArrowLeftRight size={16} aria-hidden="true" /> Swap tracks
          </button>}
        </div>
        <small>{frame.lines} lines{typeof Intl !== 'undefined' && Intl.Segmenter ? ' or ' + frame.chars + ' characters, whichever comes first' : ''}. Approximate layout, not a posting limit. Copy keeps the full text.</small>
        {b && <svg className="sy-proof__switch" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M200 0 V4 C200 17 100 7 100 24 M200 4 C200 17 300 7 300 24" fill="none"
            stroke="var(--cs-field)" strokeWidth="5" />
          <path d="M200 0 V4 C200 17 100 7 100 24 M200 4 C200 17 300 7 300 24" fill="none"
            stroke="var(--cs-card)" strokeWidth="2.5" strokeDasharray="3 2" />
          <path key={a.key} d="M200 4 C200 17 100 7 100 24 M200 4 C200 17 300 7 300 24"
            pathLength="200" stroke="var(--cs-accent)" strokeWidth="2" strokeDasharray="8 92" fill="none" />
        </svg>}
        <div className="sy-proof__tracks" data-pair={!!b}>
          {picked.map((row,index) => <Track key={index ? 'B' : 'A'}
            track={index ? 'B' : 'A'} options={rows} row={row} other={picked[1-index]}
            select={key => choose(index,key)} frame={frame} inDepot={depot} />)}
        </div>
        {!b && <p>Save another version to compare two openings side by side.</p>}
        {b && fullCopy(a) === fullCopy(b) && <p role="status">These two selections have identical text.</p>}
      </>}
    </div>
  );
}

// Defer storage reads, draft comparison and segmentation until the bench is opened.
export default function SwitchyardProof({ drafts, current }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="sy-proof" onToggle={e => setOpen(e.currentTarget.open)}>
      <summary><Split size={18} aria-hidden="true" /> Switchyard · Platform preview</summary>
      {open && <Bench drafts={drafts} current={current} />}
    </details>
  );
}
