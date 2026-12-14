import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { reschedule } from '../data/dispatch.js';

export default function SignalDesk({ posts, refresh }) {
  const { state } = useLocation();
  const [chosen, select] = useState(state?.movePlan);
  const [message, report] = useState('');
  const rows = posts.filter(p => p.status === 'scheduled').sort((a,b) =>
    (a.scheduledDate+a.scheduledTime).localeCompare(b.scheduledDate+b.scheduledTime));
  const plan = chosen == null ? rows[0] : rows.find(row => row.id === chosen);
  function move(event) {
    event.preventDefault();
    if (!plan) return;
    const fields = new FormData(event.currentTarget);
    const date = fields.get('date'), time = fields.get('time');
    try {
      reschedule(plan, date, time);
      select(plan.id);
      refresh();
      report('Moved ' + (plan.title || 'post') + ' to ' + date + ' at ' + time + ' on this device.');
    } catch (e) { report(e.message); }
  }
  return (
    <section className="st-rule st-stack" aria-label="Reschedule a post">
      <h2>Switch departures</h2>
      <p className="st-small">All scheduled plans · Local time · Nothing publishes automatically.</p>
      {!rows.length ? <div><Link to="/calendar" state={{ fromWalk: !!state?.fromWalk }}>Plan a departure</Link></div> : <>
        <label>Departure<select value={plan ? String(plan.id) : ''} onChange={e => {
          select(rows.find(row => String(row.id) === e.target.value)?.id); report('');
        }}>
          {!plan && <option value="" disabled>Choose another plan</option>}
          {rows.map(p => <option key={p.id} value={p.id}>{p.scheduledDate} {p.scheduledTime} · {p.platform} · {p.title || p.content}</option>)}
        </select></label>
        {plan && <form className="st-stack" onSubmit={move} key={JSON.stringify([plan.id, plan.scheduledDate, plan.scheduledTime])}>
          <div className="st-pair">
            <label>New date<input name="date" type="date" required defaultValue={plan.scheduledDate} /></label>
            <label>New time<input name="time" type="time" required defaultValue={plan.scheduledTime} /></label>
          </div>
          <div className="st-line"><button className="st-key" type="submit">Move departure</button>
            <Link to="/calendar" state={{ fromWalk: !!state?.fromWalk }}>Check calendar</Link></div>
        </form>}
      </>}
      <p className="st-small" role="status">{message}</p>
    </section>
  );
}
