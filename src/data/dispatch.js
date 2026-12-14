import { readCollection, readList, writeSaved } from './records.js';

// Keep only the active pointer. Draft and plan text always come from the same
// offline collections as Depot and Calendar. Never duplicate them into a log.
const key = 'spark:dispatch:v1';
const event = 'spark:dispatch-change';
const isId = id => Number.isFinite(id) || (typeof id === 'string' && !!id.trim());
const string = s => typeof s === 'string' ? s : '';
const receiptKey = post => JSON.stringify([post.id, post.scheduledDate, post.scheduledTime]);

export function ticket() {
  try {
    const cursor = JSON.parse(localStorage.getItem(key));
    if (!cursor || typeof cursor !== 'object' || (!isId(cursor.draftId) && !string(cursor.topic).trim())) return null;
    const draft = isId(cursor.draftId) && readList('savedDrafts').find(r => r.id === cursor.draftId);
    if (isId(cursor.draftId) && !draft) return null;
    const plan = draft && readList('scheduledPosts').find(row =>
      row.dispatchDraftId === draft.id && row.status === 'scheduled');
    const receipt = plan && receiptKey(plan) === cursor.sentFor &&
      ['JSON', 'TXT', 'CSV'].includes(cursor.format) && ['copied', 'requested'].includes(cursor.action)
      ? cursor.format + ' ' + cursor.action : '';
    return {
      topic: draft ? draft.topic || draft.title || draft.titles?.[0] || draft.description || draft.content : cursor.topic,
      platform: string(draft ? draft.platform : cursor.platform), draft, plan, receipt,
    };
  } catch { return null; }
}

export function listen(refresh) {
  window.addEventListener('storage', refresh);
  window.addEventListener(event, refresh);
  return () => {
    window.removeEventListener('storage', refresh);
    window.removeEventListener(event, refresh);
  };
}

export function refreshTicket() {
  window.dispatchEvent(new Event(event));
}

export function board(item, draft = false) {
  const topic = string(item.topic || item.title || item.titles?.[0] || item.description || item.content).trim();
  if (!topic || (draft && !isId(item.id))) return false;
  try {
    const pointer = draft ? { draftId: item.id } : { topic, platform: string(item.platform) };
    localStorage.setItem(key, JSON.stringify(pointer));
    refreshTicket();
    return true;
  } catch { return false; }
}

export function stamp(selection, format, action) {
  try {
    const active = ticket();
    if (!active?.plan || !selection.some(row =>
      row.type === 'schedule' && row.id === active.plan.id &&
      receiptKey(row) === receiptKey(active.plan))) return;
    const current = JSON.parse(localStorage.getItem(key));
    if (current?.draftId !== active.draft.id) return;
    localStorage.setItem(key, JSON.stringify({ ...current, sentFor: receiptKey(active.plan),
      format: format.toUpperCase(), action }));
    refreshTicket();
  } catch { /* A blocked receipt must not undo a successful copy or request. */ }
}

export function scheduleFor(draft) {
  return {
    title: draft.titles?.[0] || draft.title || draft.topic || '',
    content: draft.description || draft.content || draft.topic || '',
    platform: draft.platform,
    hashtags: draft.hashtags?.join(', ') || '',
    dispatchDraftId: draft.id,
  };
}

// Export public-facing post fields only, not private calendar notes.
export function parcel(plan) {
  const { id, title, content, platform, hashtags, scheduledDate, scheduledTime, createdAt } = plan;
  return { id, title, content, platform, hashtags, scheduledDate, scheduledTime, createdAt, type: 'schedule' };
}

export function reschedule(original, date, time) {
  const day = new Date(date + 'T' + time);
  const pad = number => String(number).padStart(2, '0');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    day.getFullYear() < 1 || [String(day.getFullYear()).padStart(4, '0'), pad(day.getMonth()+1), pad(day.getDate())].join('-') !== date ||
    pad(day.getHours()) + ':' + pad(day.getMinutes()) !== time)
    throw Error('Choose a valid local date and time.');
  const { value, damaged } = readCollection('scheduledPosts');
  if (damaged) throw Error('Calendar needs recovery. Nothing changed.');
  const stored = value.find(row => row.id === original.id);
  if (!stored || stored.status !== 'scheduled' || JSON.stringify(stored) !== JSON.stringify(original))
    throw Error('This plan changed. Refresh the tower before moving it.');
  if (stored.scheduledDate === date && stored.scheduledTime === time)
    throw Error('Choose a different departure time.');
  if (value.some(row => row !== stored && row.status === 'scheduled' && row.platform === stored.platform &&
    row.scheduledDate === date && row.scheduledTime === time))
    throw Error('This channel already has a departure in that slot.');
  try {
    writeSaved('scheduledPosts', value.map(row => row === stored ?
      { ...row, scheduledDate: date, scheduledTime: time } : row));
  } catch { throw Error('Could not save the new time on this device.'); }
  refreshTicket();
}

export function fillTemplate(template, values) {
  const fill = input => string(input).replace(/\[([^\]\n]+)\]/g, (all, word) =>
    Object.hasOwn(values, word) && string(values[word]).trim() || all);
  const tags = Array.isArray(template.hashtags) ? template.hashtags : [];
  return { title: fill(template.title), description: fill(template.description), hashtags: tags.map(fill) };
}
