// Workspace data survives releases, so validate individual rows before React
// sees them. Reading a station never migrates or deletes the original list.
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
const isId = value => Number.isFinite(value) || (typeof value === 'string' && !!value.trim());
const recovery = key => 'spark:recovered:v1:' + key;

function normalize(key, data) {
  let damaged = false;
  const repaired = value => { damaged = true; return value; };
  const fields = (row, names) => {
    const next = { ...row };
    for (const name of names) {
      if (name in row && typeof row[name] !== 'string') next[name] = repaired('');
    }
    return next;
  };
  const strings = (value, divider) => {
    if (Array.isArray(value)) return value.filter(entry => typeof entry === 'string' || repaired(false));
    return repaired(typeof value === 'string' ? value.split(divider).map(v => v.trim()).filter(Boolean) : []);
  };
  const timestamp = value => {
    if (typeof value === 'string' && Number.isFinite(Date.parse(value))) return value;
    const date = new Date(Number.isFinite(value) ? value : NaN);
    return repaired(Number.isFinite(+date) ? date.toISOString() : '');
  };

  if (key === 'exportStats') {
    if (!isObject(data) || !Number.isSafeInteger(data.totalExports) || data.totalExports < 0)
      return { value: null, damaged: true };
    const lastExport = data.lastExport == null ? null : timestamp(data.lastExport);
    return { value: { totalExports: data.totalExports, lastExport }, damaged };
  }
  if (!Array.isArray(data)) return { value: [], damaged: true };
  if (key.startsWith('bookmarked')) {
    const value = data.filter(id => isId(id) || repaired(false));
    return { value, damaged };
  }
  const ids = new Set();
  const value = [];
  for (const [index, row] of data.entries()) {
    if (!isObject(row)) { damaged = true; continue; }
    const item = fields(row, [
      'topic', 'title', 'description', 'platform', 'tone', 'type', 'name', 'category',
      'content', 'scheduledDate', 'scheduledTime', 'status', 'notes', 'recurringInterval',
      'targetAudience', 'keywords', 'contentLength',
    ]);
    for (const field of ['createdAt', 'savedAt']) if (field in row) item[field] = timestamp(row[field]);
    if ('hashtags' in row) item.hashtags = strings(row.hashtags, /[,\s]+/);
    if ('titles' in row) item.titles = strings(row.titles, /\r?\n/);
    if (key === 'customTemplates') {
      if (!isObject(row.template)) { damaged = true; continue; }
      item.template = fields(row.template, ['title', 'description']);
      if ('hashtags' in row.template) item.template.hashtags = strings(row.template.hashtags, /[,\s]+/);
      if (!item.name) item.name = repaired(item.template.title || 'Untitled');
      for (const field of ['uses', 'rating']) {
        if (!Number.isFinite(item[field])) item[field] = repaired(0);
      }
    } else if (key === 'scheduledPosts') {
      if (!item.title && !item.content) { damaged = true; continue; }
      item.scheduledDate ??= repaired('');
      item.scheduledTime ??= repaired('');
    } else {
      if (!(item.topic || item.title || item.titles?.length || item.description || item.hashtags?.length || item.content)) {
        damaged = true;
        continue;
      }
    }
    if (!isId(item.id) || ids.has(String(item.id))) {
      item.id = repaired('legacy-' + key + '-' + index);
      while (ids.has(item.id)) item.id += '-';
    }
    ids.add(String(item.id));
    value.push(item);
  }
  return { value, damaged };
}

export function readCollection(key) {
  const empty = key === 'exportStats' ? null : [];
  let secondary = false;
  try {
    const saved = localStorage.getItem(recovery(key));
    secondary = saved !== null;
    const raw = saved ?? localStorage.getItem(key);
    if (raw === null) return { value: empty, damaged: false, secondary };
    return { ...normalize(key, JSON.parse(raw)), secondary };
  } catch {
    return { value: empty, damaged: true, secondary };
  }
}

export const readList = key => readCollection(key).value;

// After an explicit edit on a damaged list, keep the original byte-for-byte.
// Never replace a corrupt recovery copy either.
export function writeSaved(key, next) {
  const { damaged, secondary } = readCollection(key);
  if (damaged && secondary) throw new Error('Saved data needs recovery');
  localStorage.setItem(secondary || damaged ? recovery(key) : key, JSON.stringify(next));
}
