import { readCollection, writeSaved } from './records.js';

const str = v => typeof v === 'string' ? v : '';
export const caption = item => str(item?.topic) || str(item?.title) || str(item?.titles?.[0]) || str(item?.description) || 'Untitled';
const body = item => str(item?.description) || str(item?.content);
const strings = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
const key = item => String(item.id);

// This station only adds drafts. It never edits a scheduled post, changes the
// current dispatch ticket, or carries private review notes onto a new revision.
export function makeRevision(item, id, now) {
  if (!item || typeof item !== 'object' || Array.isArray(item) ||
      ![item.topic, item.title, ...strings(item.titles), item.description, item.content, ...strings(item.hashtags)]
        .some(v => str(v).trim())) throw Error('Choose a post with text.');
  const row = {
    id, type: 'draft', savedAt: now, topic: caption(item), description: body(item),
    titles: strings(item.titles), hashtags: strings(item.hashtags),
  };
  for (const field of ['title', 'platform', 'tone', 'targetAudience', 'language', 'contentLength']) {
    if (str(item[field])) row[field] = item[field];
  }
  return row;
}

export const limitBytes = 256 * 1024;
export function unpack(source) {
  if (!source || source.length > limitBytes) throw Error('Choose a JSON export up to 256 KiB.');
  let rows;
  try { rows = JSON.parse(source.replace(/^\uFEFF/, '')); }
  catch { throw Error('Not a readable JSON export. Choose JSON in Export.'); }
  if (!Array.isArray(rows) || !rows.length || rows.length > 100)
    throw Error('Choose a JSON export with 1–100 posts.');
  // Project public fields only. Ignore any unrecognized properties or IDs.
  return rows.map(raw => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid post in this export.');
    const item = {};
    for (const field of ['topic', 'title', 'platform', 'tone', 'content', 'description']) {
      if (field in raw && typeof raw[field] !== 'string') throw Error('Invalid text field in this export.');
      if (raw[field]) item[field] = raw[field];
    }
    for (const field of ['titles', 'hashtags']) {
      if (field in raw && (!Array.isArray(raw[field]) || raw[field].some(v => typeof v !== 'string')))
        throw Error('Titles and tags must be text lists.');
      if (raw[field]) item[field] = raw[field];
    }
    makeRevision(item, 'proof', '');
    return item;
  });
}

export function compare(a, b) {
  const rows = [
    ['Topic', x => str(x?.topic)], ['Title', x => str(x?.title)], ['Platform', x => str(x?.platform)],
    ['Tone', x => str(x?.tone)], ['Openings', x => strings(x?.titles).join('\n')],
    ['Copy', x => body(x)], ['Tags', x => strings(x?.hashtags).join(' ')],
  ];
  return rows.map(([field, show]) => [field, show(a), show(b)]).filter(([, x, y]) => x !== y);
}

const intake = { 'image/jpeg': ['jpg', 'jpeg'], 'image/png': ['png'], 'image/webp': ['webp'], 'video/mp4': ['mp4'] };
export function scan(file, alt = '') {
  const extension = str(file?.name).toLowerCase().split('.').pop();
  const mime = str(file?.type).toLowerCase();
  const problems = [];
  if (!Object.hasOwn(intake, mime) || !intake[mime].includes(extension)) problems.push('Unsupported format or mismatched extension');
  if (!file?.size) problems.push('Empty file');
  if (!str(alt).trim()) problems.push(mime.startsWith('video/') ? 'Add a video description' : 'Add alt text');
  return problems;
}

export function handoff(item, note) {
  return [
    'Review · ' + caption(item), [str(item.platform), str(item.tone)].filter(Boolean).join(' · '),
    strings(item.titles).join('\n'), body(item), strings(item.hashtags).join(' '),
    str(note).trim() && 'Please review: ' + str(note).trim(),
  ].filter(Boolean).join('\n\n');
}

export function chooseOpening(item, line) {
  const hook = str(line).trim();
  if (!hook || hook.length > 220) throw Error('Enter an opening of up to 220 characters.');
  return { ...item, titles: [hook, ...strings(item.titles).filter(s => s !== hook)] };
}

export function withLabels(items, ids, tone, audience) {
  const chosen = new Set(ids);
  const who = str(audience).trim();
  if (!who || who.length > 100 || !str(tone).trim() || !chosen.size ||
      items.filter(row => chosen.has(key(row))).length !== chosen.size)
    throw Error('Choose drafts, a tone and an audience.');
  return items.map(row => chosen.has(key(row)) ? { ...row, tone, targetAudience: who } : row);
}

// Avoid overwriting a draft changed or removed from another tab.
export function commitDrafts(snapshot, next) {
  const { damaged, value } = readCollection('savedDrafts');
  if (damaged || JSON.stringify(snapshot) !== JSON.stringify(value))
    throw Error('Drafts changed or need recovery. Reopen Depot before saving.');
  if (new Set(next.map(key)).size !== next.length) throw Error('Revision ID conflict. Try again.');
  try { writeSaved('savedDrafts', next); }
  catch { throw Error('Could not save on this device. Make space or allow storage.'); }
  return next;
}
