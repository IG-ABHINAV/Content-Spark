import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { listen, scheduleFor, ticket } from '../data/dispatch.js';
import './dispatch.css';

export default function DispatchTicket() {
  const { state, pathname } = useLocation();
  const [active, setActive] = useState(ticket);
  useEffect(() => listen(() => setActive(ticket())), []);
  if (!active) return null;
  const { topic, platform, draft, plan, receipt } = active;
  const stops = [
    ['Idea', '/suggestions', true, {}],
    ['Draft', '/generator', draft, { railwayDraft: draft || { topic, platform } }],
    ['Schedule', plan ? '/insights' : '/calendar', plan, plan ?
      { movePlan: plan.id, signal: 'Activity' } : { railwaySchedule: draft ? scheduleFor(draft) : null }],
    ['Export', '/export', receipt, { railwayExport: { planId: plan?.id, format: state?.railwayExport?.format } }],
  ];
  const current = pathname.toLowerCase().replace(/\/+$/, '');
  return (
    <section className="dispatch-slip" aria-label="Dispatch ticket">
      <div><span>Dispatch ticket</span><b dir="auto">{topic}</b></div>
      <nav aria-label="Ticket stops">
        {stops.map(([name, to, done, data], index) => {
          const disabled = (!draft && index === 2) || (!plan && index === 3);
          const label = <><i aria-hidden="true">{done ? '✓' : index+1}</i>{name}
            <span className="sr-only">{done ? ', recorded' : ', pending'}</span></>;
          const alreadyOpen = current === to && (
            index === 0 || (index === 1 && (draft ? state?.railwayDraft?.id === draft.id : state?.railwayDraft?.topic === topic)) ||
            (index === 2 && (plan ? state?.movePlan === plan.id : state?.railwaySchedule?.dispatchDraftId === draft?.id)) ||
            (index === 3 && state?.railwayExport?.planId === plan?.id)
          );
          return disabled || alreadyOpen ?
            <span key={name} aria-disabled={disabled} aria-current={current === to ? 'step' : undefined}>{label}</span> :
            <Link key={name} to={to} state={{ ...data, fromWalk: !!state?.fromWalk }}>{label}</Link>;
        })}
      </nav>
      <small role="status">{plan ? [plan.scheduledDate, plan.scheduledTime, 'local', receipt].filter(Boolean).join(' · ') :
        draft ? 'Draft saved · Choose Schedule to plan a time.' : 'Idea ready · Save a draft to continue.'}</small>
    </section>
  );
}
