import { exportFile } from './packing.js';

const text = value => typeof value === 'string' ? value : '';
const words = typeof Intl !== 'undefined' && Intl.Segmenter
  ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;
const glyphs = typeof Intl !== 'undefined' && Intl.Segmenter
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

// A planning gauge, not a publishing validator. X account types, links and
// post types differ. Instagram and Facebook entries are editorial budgets.
const profiles = new Map([
  // https://developers.google.com/youtube/terms/required-minimum-functionality
  ['youtube', ['YouTube description (API)', 5000, 'bytes']],
  // https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post
  ['tiktok', ['TikTok video caption', 2200, 'UTF-16 units']],
  // https://www.linkedin.com/help/linkedin/answer/a528176
  ['linkedin', ['LinkedIn post', 3000, 'characters']],
  ['instagram', ['Instagram caption guide', 2200, 'characters']],
  ['facebook', ['Facebook short-post goal', 500, 'characters']],
  // https://docs.x.com/fundamentals/counting-characters
  ['twitter', ['X standard post (estimate)', 280, 'weighted units']],
]);

function bytesOf(symbol) {
  const n = symbol.codePointAt(0);
  return n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
}

function xEstimate(value) {
  let length = 0;
  const normalized = value.normalize('NFC').replace(/https?:\/\/[^\s]+/giu, 'x'.repeat(23));
  for (const piece of glyphs ? glyphs.segment(normalized) : normalized) {
    const cluster = glyphs ? piece.segment : piece;
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(cluster)) {
      length += 2;
      continue;
    }
    for (const symbol of cluster) {
      const n = symbol.codePointAt(0);
      length += n <= 0x10ff || (n >= 0x2000 && n <= 0x200d) ||
        (n >= 0x2010 && n <= 0x201f) || (n >= 0x2032 && n <= 0x2037) ? 1 : 2;
    }
  }
  return length;
}

export function weighDraft(input, platform) {
  const copy = text(input);
  const channel = text(platform).trim().toLowerCase();
  const [label, limit, unit] = profiles.get(channel === 'x' ? 'twitter' : channel)
    ?? ['Draft copy', null, 'characters'];
  let characters = 0, bytes = 0, wordCount = 0;
  for (const symbol of copy) {
    characters++;
    bytes += bytesOf(symbol);
  }
  if (words) {
    for (const token of words.segment(copy)) if (token.isWordLike) wordCount++;
  } else {
    wordCount = copy.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*/gu)?.length ?? 0;
  }
  const used = unit === 'bytes' ? bytes : unit === 'UTF-16 units' ? copy.length :
    unit === 'weighted units' ? xEstimate(copy) : characters;
  return { label, limit, unit, characters, words: wordCount, seconds: Math.ceil(wordCount / 3),
    used, overflow: limit === null ? null : Math.max(0, used - limit) };
}

// Construct a fresh public-facing payload even for history and drafts, which
// may contain private brief notes and arbitrary legacy properties.
function freightRow(item, csv) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) throw Error('Invalid post');
  function clean(value) {
    const valueText = text(value);
    // packing.js quotes and doubles embedded quotes. Also guard spreadsheet
    // prefixes obscured by control / format characters and full-width variants.
    return csv && /^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋＠－]/u.test(valueText) ? "'" + valueText : valueText;
  }
  const row = { type: ['draft', 'schedule'].includes(item.type) ? item.type : 'generated' };
  for (const key of ['topic', 'title', 'description', 'content', 'platform', 'tone']) {
    if (text(item[key])) row[key] = clean(item[key]);
  }
  for (const key of ['titles', 'hashtags']) {
    if (Array.isArray(item[key])) row[key] = item[key].filter(v => typeof v === 'string').map(clean);
  }
  for (const key of ['createdAt', 'savedAt']) {
    if (Number.isFinite(Date.parse(text(item[key])))) row[key] = item[key];
  }
  if (row.type === 'schedule') {
    row.scheduledDate = clean(item.scheduledDate);
    row.scheduledTime = clean(item.scheduledTime);
  }
  return row;
}

export function packFreight(items, selection, format) {
  if (!['txt', 'csv', 'json'].includes(format)) throw Error('Unsupported format');
  if (!Array.isArray(items) || !Array.isArray(selection) || !selection.length ||
      new Set(selection).size !== selection.length ||
      selection.some(index => !Number.isInteger(index) || index < 0 || index >= items.length))
    throw Error('Invalid freight selection');
  return exportFile(selection.map(index => freightRow(items[index], format === 'csv')), format);
}
