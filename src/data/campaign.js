// Calendar slots are wall times on this device, not UTC timestamps.
// The calendar stores recurring plans as single departures, not generated dates.
function validTime(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000') ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
  const local = new Date(date + 'T' + time);
  return local.getFullYear() === Number(date.slice(0,4)) &&
    local.getMonth() + 1 === Number(date.slice(5,7)) &&
    local.getDate() === Number(date.slice(8)) &&
    local.getHours() === Number(time.slice(0,2)) && local.getMinutes() === Number(time.slice(3));
}

const byDate = (a,b) => (a.scheduledDate + a.scheduledTime).localeCompare(b.scheduledDate + b.scheduledTime);
const channel = post => String(post.platform ?? '').trim().toLowerCase();

export function reservation(posts, post) {
  if (post.status !== 'scheduled') return '';
  if (!channel(post) || !validTime(post.scheduledDate, post.scheduledTime)) return 'Choose a valid local date, time and platform.';
  const other = posts.find(row => row.id !== post.id && row.status === 'scheduled' && channel(row) === channel(post) &&
    row.scheduledDate === post.scheduledDate && row.scheduledTime === post.scheduledTime);
  if (other) return 'Slot taken by “' + (other.title || 'Untitled') + '”. Pick a different time or platform.';
  if (post.dispatchDraftId != null && posts.some(row => row.id !== post.id && row.status === 'scheduled' &&
      row.dispatchDraftId === post.dispatchDraftId)) return 'This draft already has a departure.';
  return '';
}

export function linkOf(post) {
  if (typeof post?.railSeries !== 'string' || !post.railSeries.trim() || post.railSeries.length > 60 ||
      !Number.isInteger(post.railEpisode) || post.railEpisode < 1 || post.railEpisode > 999) return null;
  return { name:post.railSeries.trim(), number:post.railEpisode };
}

export function couple(posts, id, name, number) {
  if (!posts.some(p => p.id === id)) throw Error('Choose a saved post.');
  const next = linkOf({railSeries:name, railEpisode:Number(number)});
  if (name !== null && !next) throw Error('Enter a campaign name and an episode from 1 to 999.');
  if (next && posts.some(p => p.id !== id && linkOf(p)?.name === next.name && p.railEpisode === next.number))
    throw Error('Episode ' + next.number + ' already belongs to another post in this campaign.');
  return posts.map(post => {
    if (post.id !== id) return post;
    const copy = { ...post };
    if (next) {
      copy.railSeries = next.name;
      copy.railEpisode = next.number;
    } else {
      delete copy.railSeries;
      delete copy.railEpisode;
    }
    return copy;
  });
}

export function lineup(posts, name) {
  const rows = posts.filter(post => name && linkOf(post)?.name === name).sort(byDate);
  const numbers = new Set(), issues = [];
  let highest = 0;
  for (const row of rows) {
    const n = row.railEpisode;
    if (numbers.has(n)) issues.push('Episode ' + n + ' is duplicated.');
    else if (n < highest) issues.push('Episode ' + n + ' comes after episode ' + highest + '.');
    highest = Math.max(highest,n);
    numbers.add(n);
  }
  const missing = [];
  for (let i = 1; i <= highest; i++) if (!numbers.has(i)) missing.push(i);
  if (missing.length) issues.unshift('Missing: ' + missing.slice(0,8).join(', ') + (missing.length > 8 ? ' and ' + (missing.length-8) + ' more' : '') + '.');
  return {rows, issues};
}

export function delay(posts, name, days) {
  if (!Number.isInteger(days) || !days || Math.abs(days) > 365) throw Error('Use a whole number of days between −365 and 365, except zero.');
  const changes = [];
  const next = posts.map(post => {
    if (!name || linkOf(post)?.name !== name || !['scheduled','draft'].includes(post.status)) return post;
    if (!validTime(post.scheduledDate,post.scheduledTime)) throw Error('Check this date first: ' + post.title);
    const d = new Date(post.scheduledDate + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate()+days);
    const moved = { ...post, scheduledDate:d.toISOString().slice(0,10) };
    if (!validTime(moved.scheduledDate,moved.scheduledTime)) throw Error('That local time does not exist for ' + post.title + '. Try a different shift.');
    changes.push({before:post,after:moved});
    return moved;
  });
  if (!changes.length) throw Error('Connect a draft or scheduled post first.');
  for (const {after} of changes) {
    const reason = reservation(next,after);
    if (reason) throw Error((after.title || 'Untitled') + ': ' + reason);
  }
  return { next, changes, ...lineup(next,name) };
}
