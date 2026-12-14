import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { caption, chooseOpening, commitDrafts, compare, handoff, limitBytes, makeRevision, scan, unpack, withLabels } from '../data/revisionCounter.js';
import { refreshTicket } from '../data/dispatch.js';
import './revision-counter.css';

const tools = ['Luggage scanner', 'Lost & found', 'Conductor handoff', 'Announcement booth', 'Cargo labels', 'Return ticket'];
const tones = ['neutral', 'funny', 'professional', 'exciting', 'casual', 'informative', 'inspirational', 'engaging', 'creative'];
const idOf = row => String(row.id);
const short = row => caption(row).slice(0, 76);
const label = (row, i) => (i + 1) + '. ' + short(row) + (row.platform ? ' · ' + row.platform : '');

function Scanner() {
  const [files, setFiles] = useState([]);
  const [alts, setAlts] = useState([]);
  const [notice, setNotice] = useState('');
  return <>
    <p className="st-small">Check up to eight files here. JPEG, PNG, WebP or MP4. Names, types and sizes only. Nothing is uploaded or edited.</p>
    <label>Pick local media<input type="file" multiple onChange={e => {
      const picked = Array.from(e.target.files);
      setFiles(picked.slice(0, 8)); setAlts([]);
      setNotice(picked.length > 8 ? 'Only the first eight files are shown.' : '');
      e.target.value = '';
    }} /></label>
    {notice && <p role="status">{notice}</p>}
    {files.map((file, i) => {
      const issues = scan(file, alts[i]);
      return <div className="rc-tag" key={i}>
        <b dir="auto">{file.name}</b>
        <label>{file.type.startsWith('video/') ? 'Description' : 'Alt text'} for file {i + 1}
          <input value={alts[i] || ''} maxLength={500} onChange={e => {
            const change = alts.slice(); change[i] = e.target.value; setAlts(change);
          }}/>
        </label>
        <p role="status">{issues.join(' · ') || 'Type and text checks passed'}</p>
      </div>;
    })}
    {!!files.length && <button type="button" onClick={() => { setFiles([]); setAlts([]); setNotice(''); }}>Clear scan</button>}
  </>;
}

function Brief({ draft, update }) {
  const [note, setNote] = useState(typeof draft.reviewNote === 'string' ? draft.reviewNote : '');
  const [feedback, setFeedback] = useState('');
  const brief = handoff(draft, note);
  const manual = useRef(null);
  async function copy() {
    try { await navigator.clipboard.writeText(brief); setFeedback('Review brief copied.'); }
    catch { manual.current?.select(); setFeedback('Clipboard unavailable. Select and copy the brief manually.'); }
  }
  return <>
    <label>Note for the reviewer<textarea rows={3} maxLength={900} value={note} onChange={e => { setNote(e.target.value); setFeedback(''); }}/></label>
    <button type="button" onClick={() => update({ ...draft, reviewNote: note.trim() }, 'Review note saved on this device.')}>Save note on draft</button>
    <label>Review brief<textarea ref={manual} readOnly rows={6} value={brief} dir="auto"/></label>
    <button type="button" onClick={copy}>Copy brief</button>
    <p role="status" className="st-small">{feedback || 'Includes the note shown. Nothing is sent.'}</p>
  </>;
}

function Booth({ draft, revise }) {
  const [lines, setLines] = useState([draft.titles?.[0] || short(draft), draft.titles?.[1] || ''].map(s => s.slice(0, 220)));
  const [feedback, setFeedback] = useState('');
  const current = useRef(null);
  function stop() {
    if (current.current) {
      current.current = null;
      window.speechSynthesis?.cancel();
    }
  }
  useEffect(() => () => stop(), []);
  function speak(i) {
    stop();
    try {
      const engine = window.speechSynthesis;
      const voices = engine.getVoices().filter(voice => voice.localService === true);
      const lang = /[\u0900-\u097F]/.test(lines[i]) ? 'hi' : 'en';
      const voice = voices.find(v => v.lang.toLowerCase().startsWith(lang));
      if (!voice) throw Error();
      const speech = new SpeechSynthesisUtterance(lines[i]);
      speech.voice = voice; speech.lang = voice.lang;
      const finish = message => {
        if (current.current === speech) { current.current = null; setFeedback(message); }
      };
      speech.onend = () => finish('Finished playing.');
      speech.onerror = () => finish('Playback unavailable. Compare the two lines in text.');
      current.current = speech;
      setFeedback('Playing ' + (i ? 'B' : 'A') + '…');
      engine.speak(speech);
    } catch {
      current.current = null;
      setFeedback('No matching on-device voice ready. Retry or compare in text.');
    }
  }
  return <>
    <p className="st-small">Try the first title out loud with an on-device English or Hindi voice. Choosing a line creates a separate draft.</p>
    {lines.map((line, i) => {
      const letter = i ? 'B' : 'A';
      return <div key={i} className="rc-tag">
        <label>Opening {letter}<textarea dir="auto" rows={2} value={line} maxLength={220} onChange={e => {
          stop(); setFeedback(''); const next = lines.slice(); next[i] = e.target.value; setLines(next);
        }}/></label>
        <div className="st-line">
          <button type="button" disabled={!line.trim()} onClick={() => speak(i)}>Play {letter}</button>
          <button type="button" disabled={!line.trim()} onClick={() => { stop(); setFeedback(''); revise(chooseOpening(draft, line)); }}>Use {letter} in a copy</button>
        </div>
      </div>;
    })}
    <button type="button" onClick={() => { stop(); setFeedback('Stopped.'); }}>Stop playback</button>
    <p role="status" className="st-small">{feedback}</p>
  </>;
}

function Labels({ drafts, save }) {
  const [ids, setIds] = useState([]);
  const [tone, setTone] = useState('professional');
  const [who, setWho] = useState('');
  const presets = drafts.filter(d => tones.includes(d.tone) && d.targetAudience?.trim());
  const chosen = ids.filter(id => drafts.some(row => idOf(row) === id));
  return <>
    {!!presets.length && <label>Reuse a saved pair<select value="" onChange={e => {
      const row = presets.find(d => idOf(d) === e.target.value);
      if (row) { setTone(row.tone); setWho(row.targetAudience.slice(0, 100)); }
    }}><option value="">Choose a draft’s labels</option>
      {presets.map(row => <option key={row.id} value={row.id}>{row.tone} · {row.targetAudience}</option>)}
    </select></label>}
    <label>Tone<select value={tone} onChange={e => setTone(e.target.value)}>{tones.map(t => <option key={t}>{t}</option>)}</select></label>
    <label>Audience<input value={who} maxLength={100} onChange={e => setWho(e.target.value)}/></label>
    <div role="group" aria-label="Drafts to label" className="rc-list">
      {drafts.map((row, i) => <label className="rc-pick" key={row.id}>
        <input type="checkbox" checked={chosen.includes(idOf(row))} onChange={e => {
          setIds(e.target.checked ? [...chosen, idOf(row)] : chosen.filter(v => v !== idOf(row)));
        }}/>{label(row, i)}
      </label>)}
    </div>
    <p className="st-small">Replaces tone and audience on the selected drafts only. Copy and calendar slots stay unchanged.</p>
    <button type="button" disabled={!chosen.length || !who.trim()} onClick={() => {
      if (save(withLabels(drafts, chosen, tone, who), 'Labels applied to ' + chosen.length + ' draft(s).')) setIds([]);
    }}>Apply labels to {chosen.length}</button>
  </>;
}

function Ticket({ draft, revise }) {
  const [posts, setPosts] = useState([]);
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState('');
  const version = useRef(0);
  async function load(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    const job = ++version.current;
    setNotice('Reading locally…'); setIndex(0); setPosts([]);
    try {
      if (!/\.json$/i.test(file.name) || !file.size || file.size > limitBytes)
        throw Error('Choose a JSON export up to 256 KiB.');
      const rows = unpack(await file.text());
      if (job === version.current) { setPosts(rows); setNotice(rows.length + ' post(s) ready.'); }
    } catch (err) {
      if (job === version.current) setNotice(err?.name === 'Error' ? err.message : 'Could not read this file.');
    }
  }
  const post = posts[index];
  const diff = post ? compare(draft, post) : [];
  return <>
    <label>Content Spark JSON · 256 KiB max<input type="file" accept=".json,application/json" onChange={load}/></label>
    <p className="st-small" role="status">{notice || 'Only public post fields are imported. The original draft and schedule stay untouched.'}</p>
    {post && <>
      <label>Incoming post<select value={index} onChange={e => setIndex(Number(e.target.value))}>
        {posts.map((row, i) => <option key={i} value={i}>{label(row, i)}</option>)}
      </select></label>
      <p>{draft ? diff.length ? 'Changed fields' : 'Public fields match.' : 'New draft preview'}</p>
      <div className="rc-list">{diff.map(([field, before, after]) => <div key={field} className="rc-tag">
        <b>{field}</b>
        {draft && <p className="st-prose" dir="auto">Current: {before || '—'}</p>}
        <p className="st-prose" dir="auto">Incoming: {after || '—'}</p>
      </div>)}</div>
      <button type="button" onClick={() => { if (revise(post)) { setPosts([]); setNotice(''); } }}>Save as new revision</button>
    </>}
  </>;
}

export default function RevisionCounter({ drafts, history, setDrafts }) {
  const [tool, setTool] = useState(0);
  const [picked, setPicked] = useState('');
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  const choices = tool === 1 ? [...drafts, ...history] : drafts;
  const code = row => (drafts.includes(row) ? 'd:' : 'h:') + idOf(row);
  const draft = choices.find(row => code(row) === picked) || choices[0];
  function save(next, feedback) {
    try {
      setDrafts(commitDrafts(drafts, next)); refreshTicket();
      setMessage(feedback); return true;
    } catch (err) { setMessage(err.message); return false; }
  }
  function revise(row) {
    const id = 'rev-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
    const next = makeRevision(row, id, new Date().toISOString());
    if (draft) setPicked(code(draft));
    return save([next, ...drafts], 'New copy saved in Drafts. Originals kept.');
  }
  return <details className="rc-counter" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>Revision counter · check media, restore & review</summary>
    {open && <div className="st-stack">
      <div className="rc-tools" role="group" aria-label="Revision tools">
        {tools.map((name, i) => <button type="button" key={name} aria-pressed={i === tool} onClick={() => { setTool(i); setMessage(''); }}>{name}</button>)}
      </div>
      {tool !== 0 && tool !== 4 && draft && <label>{tool === 1 ? 'Choose a saved version' : tool === 5 ? 'Compare with' : 'Working draft'}
        <select value={code(draft)} onChange={e => { setPicked(e.target.value); setMessage(''); }}>
          {choices.map((row, i) => <option key={code(row)} value={code(row)}>
            {drafts.includes(row) ? 'Draft' : 'History'} · {label(row, i)} · {row.savedAt || row.createdAt || 'Undated'}
          </option>)}
        </select>
      </label>}
      {tool === 0 && <Scanner/>}
      {!draft && tool !== 0 && tool !== 5 && <p>Save a draft first. <Link to="/generator">Open Draft</Link></p>}
      {tool === 1 && draft && <>
        <p className="st-small">Restore any saved version as a new draft. Deleted entries are not retained.</p>
        <p className="rc-list st-prose" dir="auto">{handoff(draft, '')}</p>
        <button type="button" onClick={() => revise(draft)}>Restore as a new copy</button>
      </>}
      {tool === 2 && draft && <Brief key={code(draft)} draft={draft} update={(row, text) => save(drafts.map(item => item === draft ? row : item), text)} />}
      {tool === 3 && draft && <Booth key={code(draft)} draft={draft} revise={revise}/>}
      {tool === 4 && draft && <Labels drafts={drafts} save={save}/>}
      {tool === 5 && <Ticket draft={draft} revise={revise}/>}
      <p className="st-small" role="status">{message}</p>
    </div>}
  </details>;
}
