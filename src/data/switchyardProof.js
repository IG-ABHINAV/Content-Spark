// Local editorial viewing windows, deliberately not third-party posting limits.
export const windows = [
  { id:'instagram', name:'Instagram', chars:125, lines:3 },
  { id:'linkedin', name:'LinkedIn', chars:190, lines:4 },
  { id:'twitter', name:'X / Twitter', chars:240, lines:6 },
  { id:'youtube', name:'YouTube', chars:100, lines:2 },
  { id:'tiktok', name:'TikTok', chars:90, lines:2 },
  { id:'facebook', name:'Facebook', chars:180, lines:4 },
  { id:'compact', name:'Compact feed', chars:120, lines:3 },
];

const str = value => typeof value === 'string' && value.trim() ? value : '';
const strings = values => Array.isArray(values) ? values.map(str).filter(Boolean) : [];

export function viewFor(platform) {
  const key = str(platform).trim().toLowerCase();
  return windows.find(w => w.id === (key === 'x' ? 'twitter' : key)) || windows[windows.length - 1];
}

// A variant is a real document or one of its actual title options, never generated copy.
export function variants(current, drafts) {
  const rows = [];
  function append(item, live, position) {
    if (!item || typeof item !== 'object') return;
    if (!live && !Number.isFinite(item.id) && !str(item.id)) return;
    const titles = [...new Set(strings(item.titles))];
    if (!titles.length) titles.push(str(item.title) || str(item.topic));
    const body = str(item.description) || str(item.content);
    const tags = strings(item.hashtags).join(' ');
    if (!body && !tags && !titles[0]) return;
    const source = live ? 'live' : 'draft:' + item.id;
    for (const [index, title] of titles.entries()) {
      const prefix = live ? 'Editor' : 'Draft ' + (position+1);
      const caption = (title || body || tags).split(/\r?\n/, 1)[0];
      rows.push({ key:JSON.stringify([source,index]), source, item, title, body, tags, live,
        label:prefix + (titles.length > 1 ? ' · Lead ' + (index+1) : '') + ' · ' + caption });
    }
  }
  append(current, true, 0);
  if (Array.isArray(drafts)) drafts.forEach((item,i) => append(item,false,i));
  return rows;
}

export function fullCopy(row) {
  return [row.title, row.body, row.tags].filter(Boolean).join('\n\n');
}

export function resolvePair(rows, left, right) {
  const a = rows.find(r => r.key === left) || rows[0];
  if (!a) return [];
  const different = r => r.title !== a.title || r.body !== a.body || r.tags !== a.tags;
  const b = rows.find(r => r.key === right && r !== a) ||
    rows.find(r => r.source !== a.source && different(r)) ||
    rows.find(r => r !== a && different(r)) ||
    rows.find(r => r !== a);
  return b ? [a,b] : [a];
}

const segmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined,{ granularity:'grapheme' }) : null;

// Never split a conjunct, flag, combined accent or emoji family to fake a preview.
// Older browsers without segmentation retain the text and use CSS line clamping.
export function excerpt(text, frame, splitter = segmenter) {
  if (!splitter) return { text, reason:'visual' };
  let count = 0, line = 1;
  for (const { segment, index } of splitter.segment(text)) {
    const newline = /\r|\n/.test(segment);
    if (count >= frame.chars || (newline && line >= frame.lines)) {
      return { text:text.slice(0,index) + '…', reason:count >= frame.chars ? 'characters' : 'lines' };
    }
    if (newline) line++;
    count++;
  }
  return { text, reason:'' };
}
