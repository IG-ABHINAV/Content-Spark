import { refreshTicket, ticket } from '../data/dispatch.js';
import { readCollection, writeSaved } from '../data/records';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Check, Copy, Plus, Repeat, Save, Trash2, X } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import './Workstations.css';
import { reservation, linkOf } from '../data/campaign.js';
import CampaignBoard from '../components/CampaignBoard.jsx';

// Calendar fields represent local dates, not UTC instants.
function getDateString(date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return [year, month, day].join('-');
}

function initialSchedule(value) {
  const { date, time } = value ?? {};
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;

  const day = new Date(date + 'T12:00:00');
  if (day.getFullYear() < 1 || getDateString(day) !== date) return null;
  return { date, time, day };
}

const platforms = ['Instagram', 'LinkedIn', 'Twitter', 'YouTube', 'Facebook', 'TikTok'];
const statuses = ['Scheduled', 'Draft', 'Published'];
const intervals = ['Daily', 'Weekly', 'Biweekly', 'Monthly'];
const emptyPost = {
  title: '', content: '', platform: 'instagram', scheduledDate: '', scheduledTime: '',
  status: 'scheduled', recurring: false, recurringInterval: 'weekly', hashtags: '', notes: '',
};

function Options({ values }) {
  return values.map(value => <option key={value} value={value.toLowerCase()}>{value}</option>);
}

function ScheduleForm({ post, posts, setPost, onSave, onCancel, message }) {
  const check = post.status === 'scheduled' && post.scheduledDate && post.scheduledTime;
  const conflict = check ? reservation(posts,post) : '';
  const bind = key => ({
    id: 'schedule-input-' + key,
    name: key,
    value: post[key],
    onChange: event => setPost({ ...post, [key]: event.target.value }),
  });

  return (
    <section className="rw-entry" role="dialog" aria-labelledby="schedule-title"
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onCancel();
        }
      }}>
      <header className="rw-heading">
        <h1 id="schedule-title">Schedule New Post</h1>
        <button type="button" className="rw-icon" aria-label="Close schedule form" onClick={onCancel}><X size={20} /></button>
      </header>
      <p className="rw-note">This calendar saves plans on your device. It doesn’t publish posts.</p>
      <form className="rw-fields" onSubmit={onSave}>
        <label className="rw-wide">
          Post Title *
          <input type="text" {...bind('title')} autoFocus required placeholder="Enter your post title…" />
        </label>
        <label className="rw-wide">
          Content *
          <textarea rows={3} {...bind('content')} required placeholder="Write your post content here…" />
        </label>
        <label>
          Platform *
          <select {...bind('platform')}><Options values={platforms} /></select>
        </label>
        <label>
          Status
          <select {...bind('status')} disabled={post.dispatchDraftId != null}><Options values={statuses} /></select>
        </label>
        <label>
          Scheduled Date *
          <input type="date" {...bind('scheduledDate')} required />
        </label>
        <label>
          Scheduled Time *
          <input type="time" {...bind('scheduledTime')} required />
        </label>
        {check && <p className="rw-wide rw-note" role="status">
          {conflict || 'Slot available. Save to reserve this departure on this device.'}
          {post.recurring && ' Only the listed departure is checked, not future repeats.'}
        </p>}
        <label className="rw-wide">
          Hashtags (comma-separated)
          <input type="text" {...bind('hashtags')} placeholder="#hashtag1, #hashtag2" />
        </label>
        <div className="rw-wide rw-row">
          <label className="rw-check">
            <input type="checkbox" id="recurring" checked={post.recurring}
              onChange={e => setPost({ ...post, recurring: e.target.checked })} />
            Make this a recurring post
          </label>
          {post.recurring && <select aria-label="Repeat interval" {...bind('recurringInterval')}>
            <Options values={intervals} />
          </select>}
        </div>
        <label className="rw-wide">
          Notes (optional)
          <textarea {...bind('notes')} rows={2} placeholder="Add any notes or reminders…" />
        </label>
        {message && <p role="alert" className="rw-wide">{message}</p>}
        <div className="rw-wide rw-actions">
          <button type="submit" disabled={!!conflict} className="rw-button rw-primary"><Save size={16} />Schedule Post</button>
          <button type="button" className="rw-button" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </section>
  );
}

function MonthBoard({ month, choose, selected, posts, move, today }) {
  const year = month.getFullYear();
  const index = month.getMonth();
  const first = new Date(year, index, 1).getDay();
  const length = new Date(year, index + 1, 0).getDate();
  const localToday = getDateString(new Date());

  return (
    <section className="rw-board" aria-label="Monthly schedule">
      <div className="rw-month">
        <button className="rw-icon" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={20} /></button>
        <h2 aria-live="polite">{month.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
        <button className="rw-icon" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={20} /></button>
        <button className="rw-now" onClick={today}>Today</button>
      </div>
      <div className="rw-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(label => <span key={label}>{label}</span>)}
        {Array.from({ length }, (_, i) => {
          const date = new Date(year, index, i + 1);
          const day = getDateString(date);
          const count = posts.filter(item => item.scheduledDate === day).length;
          return (
            <button type="button" key={day} className="rw-day" style={i ? undefined : { gridColumnStart: first + 1 }}
              aria-label={`${date.toLocaleDateString('default', { dateStyle: 'long' })}, ${count} posts`}
              aria-current={localToday === day ? 'date' : undefined}
              aria-pressed={selected === day} onClick={() => choose(day)}>
              {i + 1}
              {count > 0 && <span className="rw-signal" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PostTicket({ post, onRemove, onToggle, setMessage, showCampaign, active }) {
  const link = linkOf(post);
  const published = post.status === 'published';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(post.content);
      setMessage('Post copied.');
    } catch {
      setMessage('Clipboard access is blocked. Select the text to copy it manually.');
    }
  };
  return (
    <article className="rw-post" aria-current={active ? 'true' : undefined}>
      <div className="rw-row">
        <strong dir="auto">{post.title}</strong>
        <span className="rw-stamp">{post.status}</span>
      </div>
      <small>{post.scheduledDate} · {post.scheduledTime} · {platforms.find(p => p.toLowerCase() === post.platform) || post.platform}</small>
      <p dir="auto">{post.content}</p>
      {post.hashtags?.length > 0 && <small>{post.hashtags.join(' ')}</small>}
      {post.recurring && <small><Repeat size={13} aria-hidden="true" /> {post.recurringInterval}</small>}
      {post.notes && <small>Notes: {post.notes}</small>}
      <button type="button" className="rw-button" onClick={showCampaign}>
        {link ? link.name + ' · Episode ' + link.number : 'Connect to campaign'}
      </button>
      <div className="rw-links">
        <button onClick={onToggle}><Check size={16} />Mark {published ? 'scheduled' : 'published'}</button>
        <button className="rw-icon" onClick={copy} aria-label={`Copy ${post.title}`}><Copy size={16} /></button>
        <button className="rw-icon" onClick={onRemove} aria-label={`Delete ${post.title}`}><Trash2 size={16} /></button>
      </div>
    </article>
  );
}

export default function Calendar() {
  const { colors } = useTheme();
  const { state } = useLocation();
  // A browser reload can retain the ticket's original router state. Do not
  // reopen a spent scheduling form or allow it to mask the saved departure.
  const [existing] = useState(() => {
    const id = state?.railwaySchedule?.dispatchDraftId;
    if (id == null) return null;
    const plan = readCollection('scheduledPosts').value.find(p =>
      p.status === 'scheduled' && p.dispatchDraftId === id);
    if (!plan) return null;
    return { id: plan.id, slot: initialSchedule({ date: plan.scheduledDate, time: plan.scheduledTime }) };
  });
  const [schedule] = useState(() => existing ? null : initialSchedule(state?.railwaySchedule));
  const [incoming] = useState(() => {
    if (existing) return null;
    const draft = state?.railwaySchedule;
    if (typeof draft?.title !== 'string' || !draft.title.trim()) return null;
    return {
      title: draft.title,
      dispatchDraftId: draft.dispatchDraftId,
      content: typeof draft.content === 'string' ? draft.content : '',
      platform: platforms.some(name => name.toLowerCase() === draft.platform) ? draft.platform : 'instagram',
      hashtags: typeof draft.hashtags === 'string' ? draft.hashtags : '',
    };
  });
  const [month, setMonth] = useState(() => existing?.slot?.day ?? schedule?.day ?? new Date());
  const [showForm, setShowForm] = useState(Boolean(schedule || incoming));
  const [selected, setSelected] = useState(existing?.slot?.date ?? schedule?.date ?? '');
  const [posts, setPosts] = useState([]);
  const [campaign,setCampaign] = useState(false);
  const [focusId,setFocusId] = useState(existing?.id ?? null);
  const [platform, setPlatform] = useState('all');
  const [status, setStatus] = useState('all');
  const [message, setMessage] = useState('');
  const [newPost, setNewPost] = useState({
    ...emptyPost, ...incoming, scheduledDate: schedule?.date ?? '', scheduledTime: schedule?.time ?? '',
  });
  const create = useRef(null);
  const returning = useRef(false);

  useEffect(() => {
    const saved = readCollection('scheduledPosts');
    setPosts(saved.value);
    if (saved.damaged) setMessage('Some saved posts couldn’t be read as-is. Originals are unchanged.');
  }, []);

  useEffect(() => {
    if (!showForm && returning.current) {
      create.current?.focus();
      returning.current = false;
    }
  }, [showForm]);

  function persist(next, feedback) {
    const {value:fresh, damaged} = readCollection('scheduledPosts');
    if (damaged) {
      setMessage('Calendar needs recovery. Your original posts are unchanged.');
      return false;
    }
    if (JSON.stringify(posts) !== JSON.stringify(fresh)) {
      setPosts(fresh);
      setMessage('The calendar changed in another tab. Review it and try again.');
      return false;
    }
    try {
      writeSaved('scheduledPosts', next);
      setPosts(next);
      refreshTicket();
      setMessage(feedback);
      return true;
    } catch {
      setMessage('Could not save changes on this device. Check browser storage.');
      return false;
    }
  }

  function open() {
    setNewPost({ ...newPost, dispatchDraftId: undefined, scheduledDate: selected || newPost.scheduledDate });
    setMessage('');
    setShowForm(true);
  }

  function close() {
    returning.current = true;
    setShowForm(false);
  }

  function save(event) {
    event.preventDefault();
    const slot = initialSchedule({ date: newPost.scheduledDate, time: newPost.scheduledTime });
    if (!slot || !newPost.title.trim() || !newPost.content.trim()) {
      setMessage('Please fill in all required fields.');
      return;
    }
    if (newPost.dispatchDraftId != null) {
      const active = ticket();
      if (newPost.dispatchDraftId !== active?.draft?.id)
        return setMessage('The active ticket changed. Reopen it before scheduling.');
      if (active.plan && newPost.status === 'scheduled')
        return setMessage('Already scheduled. Use Switch departures at Signal Tower to change the time.');
    }
    const conflict = reservation(posts,newPost);
    if (conflict) return setMessage(conflict);
    const post = {
      id: `post-${Date.now()}`,
      ...newPost,
      hashtags: newPost.hashtags.split(',').map(tag => tag.trim()).filter(Boolean),
      createdAt: new Date().toISOString(),
    };
    if (!persist([...posts, post], 'Post saved to your local calendar.')) return;
    setFocusId(post.id);
    setCampaign(false);
    setMonth(slot.day);
    setSelected(slot.date);
    setStatus('all');
    setPlatform('all');
    setNewPost(emptyPost);
    close();
  }

  function move(by) {
    const next = new Date(month);
    next.setMonth(next.getMonth() + by, 1);
    setMonth(next);
    setSelected('');
  }

  const filtered = posts.filter(p => (platform === 'all' || platform === p.platform)
    && (status === 'all' || status === p.status));
  const list = filtered.filter(p => !selected || p.scheduledDate === selected)
    .sort((a, b) => (a.scheduledDate + a.scheduledTime).localeCompare(b.scheduledDate + b.scheduledTime));

  const focus = posts.find(p => p.id === focusId) ?? (campaign ? posts[0] : list[0]);
  const fold = useRef(null);

  function switchView(next, item = focus) {
    if (item) {
      setFocusId(item.id);
      if (!next) {
        setPlatform('all');
        setStatus('all');
        const slot = initialSchedule({date:item.scheduledDate,time:item.scheduledTime});
        setSelected(slot?.date || '');
        if (slot) setMonth(slot.day);
      }
    }
    setMessage('');
    setCampaign(next);
    fold.current?.focus({preventScroll:true});
    fold.current?.scrollIntoView?.({block:'nearest'});
  }

  function toggle(post) {
    const change = { ...post, status:post.status === 'published' ? 'scheduled' : 'published' };
    const reason = reservation(posts,change);
    if (reason) return setMessage(reason);
    persist(posts.map(p => p.id === post.id ? change : p), 'Local status updated.');
  }

  return (
    <div className={`rail-work rail-schedule ${colors.background}`}>
      {showForm ? (
        <ScheduleForm posts={posts} post={newPost} setPost={setNewPost} onSave={save} message={message}
          onCancel={() => { setMessage(''); if (newPost.dispatchDraftId != null) setNewPost(emptyPost); close(); }} />
      ) : (
        <>
          <header className="rw-heading">
            <h1>Content Calendar</h1>
            <button className="rw-button rw-primary" ref={create} onClick={open}>
              <Plus size={17} aria-hidden="true" />Schedule New Post
            </button>
          </header>
          <div className="rw-actions cb-tabs" tabIndex={-1} ref={fold} role="group" aria-label="Timetable view">
            <button className="rw-button" type="button" aria-pressed={!campaign} onClick={() => campaign && switchView(false)}>Calendar</button>
            <button className="rw-button" type="button" aria-pressed={campaign} onClick={() => !campaign && switchView(true, list.find(p => p.id === focusId) ?? list[0] ?? posts[0])}>Campaign</button>
          </div>
          {campaign ? <>
            <p className="rw-note" role="status">{message}</p>
            <CampaignBoard posts={posts} post={focus} pick={p => setFocusId(p.id)} persist={persist} />
          </> : <>
          <MonthBoard month={month} selected={selected} posts={filtered} move={move}
            choose={day => setSelected(selected === day ? '' : day)}
            today={() => { setMonth(new Date()); setSelected(getDateString(new Date())); }} />
          <div className="rw-filters">
            <select aria-label="Filter by platform" value={platform} onChange={e => setPlatform(e.target.value)}>
              <option value="all">All Platforms</option><Options values={platforms} />
            </select>
            <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="all">All Posts</option><Options values={[...statuses, 'Failed']} />
            </select>
          </div>
          <p className="rw-note" role="status">{message}</p>
          <div className="rw-row">
            <h2 aria-live="polite">{selected
              ? `Posts for ${new Date(selected + 'T12:00:00').toLocaleDateString()}` : 'All posts'} ({list.length})</h2>
            {selected && <button type="button" className="rw-all" onClick={() => setSelected('')}>Show all</button>}
          </div>
          {!list.length && <p className="rw-note">{posts.length && filtered.length === 0
            ? 'No posts match these filters.' : 'No posts scheduled' + (selected ? ' for this date.' : '.')}</p>}
          {list.map(post => (
            <PostTicket key={post.id} post={post} setMessage={setMessage}
              active={post.id === focusId} showCampaign={() => switchView(true,post)}
              onRemove={() => persist(posts.filter(p => p.id !== post.id), 'Post removed.')}
              onToggle={() => toggle(post)} />
          ))}
          </>}
          <p className="rw-note">
            {statuses.map(name => `${name}: ${posts.filter(p => p.status === name.toLowerCase()).length}`).join(' · ')}
            {' · '}Recurring: {posts.filter(p => p.recurring).length}
          </p>
          <div className="rw-links">
            <Link to="/templates">Browse Templates</Link>
            <Link to="/insights">View Insights</Link>
          </div>
        </>
      )}
    </div>
  );
}
