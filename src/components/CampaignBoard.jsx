import { useState } from 'react';
import { couple, delay, lineup, linkOf } from '../data/campaign.js';
import './campaign.css';

const titleOf = post => post.title || (post.content || '').slice(0,56) || 'Untitled';

function CouplingBay({posts, post, persist}) {
  const link = linkOf(post);
  const names = [...new Set(posts.map(p => linkOf(p)?.name).filter(Boolean))];
  const [name, setName] = useState(link?.name || '');
  const [number, setNumber] = useState(link?.number || 1);
  const [error, setError] = useState('');

  function choose(value) {
    setName(value);
    const used = new Set(lineup(posts,value).rows.filter(p => p.id !== post.id).map(p => p.railEpisode));
    let n = 1;
    while (used.has(n)) n++;
    setNumber(n);
  }
  function save(value) {
    try {
      const next = couple(posts,post.id,value,number);
      setError('');
      persist(next, value === null ? 'Post unlinked. Its original schedule is intact.' : 'Episode linked on this device.');
    } catch (err) { setError(err.message); }
  }
  return <details className="cb-box" open={!link}>
    <summary>{link ? 'Edit series link' : 'Connect this post to a series'}</summary>
    <form className="rw-fields" onSubmit={e => { e.preventDefault(); save(name.trim()); }}>
      {names.length > 0 && <label className="rw-wide">Existing campaign
        <select value={names.includes(name) ? name : ''} onChange={e => choose(e.target.value)}>
          <option value="">New campaign</option>
          {names.map(s => <option key={s}>{s}</option>)}
        </select>
      </label>}
      <label>Campaign name<input required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
      <label>Episode<input required type="number" min={1} max={999} step={1} value={number} onChange={e => setNumber(e.target.value)} /></label>
      {error && <p role="alert" className="rw-wide">{error}</p>}
      <div className="rw-actions rw-wide">
        <button className="rw-button rw-primary" type="submit">Save link</button>
        {link && <button className="rw-button" type="button" onClick={() => save(null)}>Unlink post</button>}
      </div>
    </form>
  </details>;
}

function DelayBoard({posts, name, persist, pick}) {
  const [days,setDays] = useState('1');
  const [review,setReview] = useState(null);
  const [error,setError] = useState('');
  const current = review?.source === posts ? review : null;
  function preview() {
    try {
      const plan = delay(posts,name,Number(days));
      setReview({ ...plan, source:posts });
      setError('');
    } catch(err) { setError(err.message); setReview(null); }
  }
  return <section className="cb-box" aria-label="Delay board">
    <h2>Delay board</h2>
    <p className="rw-note">Shift every draft and scheduled post in {name}. Published and failed posts stay put. Local times stay the same.</p>
    <div className="rw-fields">
      <label>Days (+ later, − earlier)
        <input type="number" value={days} min={-365} max={365} step={1}
          onChange={e => {setDays(e.target.value);setReview(null);setError('');}} />
      </label>
      <button type="button" className="rw-button" onClick={preview}>Preview shift</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {current && <div aria-live="polite">
      <p className="rw-note">Review {current.changes.length} changes before applying.</p>
      <ul>{current.changes.map(({before,after}) => <li key={before.id}>
        <strong>{titleOf(before)}</strong><br />{before.scheduledDate} → {after.scheduledDate} · {after.scheduledTime} · {after.platform}
      </li>)}</ul>
      {current.issues.map((text,i) => <p className="rw-note" key={i}>{text}</p>)}
      <div className="rw-actions">
        <button className="rw-button rw-primary" type="button" onClick={() => {
          if (persist(current.next,'Campaign shifted on this device. Nothing was published.')) setReview(null);
        }}>Apply these dates</button>
        <button type="button" className="rw-button" onClick={() => pick(current.rows)}>Rehearse shift</button>
        <button type="button" className="rw-button" onClick={() => setReview(null)}>Cancel shift</button>
      </div>
    </div>}
  </section>;
}

function Rehearsal({rows, close}) {
  const [index,setIndex] = useState(0);
  const row = rows[index];
  return <section className="cb-box cb-stage" aria-label="Campaign rehearsal">
    <div aria-live="polite">
      <small>REHEARSAL · {index + 1} OF {rows.length}</small>
      <h2>Ep. {row.railEpisode} · {titleOf(row)}</h2>
      <p>{row.scheduledDate} · {row.scheduledTime} · {row.platform} · {row.status}</p>
      <p dir="auto">{row.content}</p>
      {row.hashtags?.length > 0 && <p>{row.hashtags.join(' ')}</p>}
    </div>
    <div className="rw-actions">
      <button className="rw-button" type="button" disabled={!index} onClick={() => setIndex(i => Math.max(0,i-1))}>Previous</button>
      <button className="rw-button" type="button" disabled={index === rows.length-1} onClick={() => setIndex(i => Math.min(rows.length-1,i+1))}>Next</button>
      <button className="rw-button" type="button" onClick={close}>End rehearsal</button>
    </div>
    <p className="rw-note">Read-only preview. No dates saved or posts sent.</p>
  </section>;
}

export default function CampaignBoard({posts, post, pick, persist}) {
  const [rehearsing,setRehearsing] = useState(null);
  const link = linkOf(post);
  const {rows,issues} = lineup(posts,link?.name);
  const rehearsal = rehearsing?.source === posts && rehearsing.id === post?.id ? rehearsing.rows : null;
  const play = items => setRehearsing({source:posts,id:post.id,rows:items});
  if (!post) return <p className="rw-note">Save a calendar post first. Drafts work too.</p>;
  return <section className="cb" aria-label="Campaign timetable">
    <label>Saved post · all dates
      <select value={String(post.id)} onChange={e => pick(posts.find(p => String(p.id) === e.target.value))}>
        {posts.map(p => <option key={p.id} value={String(p.id)}>{titleOf(p)} · {p.scheduledDate} {p.scheduledTime} · {p.platform}</option>)}
      </select>
    </label>
    {link && <div className="cb-box cb-coupled">
      <div className="rw-row"><h2>{link.name}</h2><span className="rw-stamp">{rows.length} posts</span></div>
      <ol>{rows.map(row => <li key={row.id}>
        <button type="button" aria-pressed={post.id === row.id} onClick={() => pick(row)}>
          <b>{row.railEpisode}</b><span>{titleOf(row)}<small>{row.scheduledDate} · {row.scheduledTime} · {row.platform}</small></span>
        </button>
      </li>)}</ol>
      <p className="rw-note" role="status">{issues.join(' ') || 'Episodes in order by calendar time.'}</p>
      <button className="rw-button" type="button" onClick={() => play(rows)}>Rehearse campaign</button>
    </div>}
    {rehearsal && <Rehearsal rows={rehearsal} close={() => setRehearsing(null)} />}
    <div hidden={!!rehearsal}>
      <CouplingBay key={JSON.stringify([post.id,link])} posts={posts} post={post} persist={persist} />
      {link && <DelayBoard key={link.name} posts={posts} name={link.name} persist={persist} pick={play} />}
    </div>
  </section>;
}
