function csvField(value) {
  // Keep user text inside a single, non-formula cell.
  const text = String(value);
  const prefix = /^\s*[=+@-]/.test(text) ? "'" : '';
  return `"${prefix}${text.replace(/"/g, '""')}"`;
}

const title = item => item.topic || item.title || item.titles?.[0] || 'Untitled';
function dateLabel(item, time = false) {
  const date = item.createdAt || item.savedAt;
  if (!date) return 'No date';
  return time ? new Date(date).toLocaleString() : new Date(date).toLocaleDateString();
}

const itemKind = item => item.type === 'schedule' ? 'Planned' : item.type === 'draft' ? 'Draft' : 'Generated';
function exportFile(data, format) {
  if (format === 'csv') {
    const headers = ['Topic', 'Platform', 'Tone', 'Description', 'Hashtags', 'Created', 'Type'];
    const hasPlan = data.some(item => item.type === 'schedule');
    if (hasPlan) headers.push('Local date', 'Local time');
    const rows = data.map(item => [
      title(item), item.platform || '', item.tone || '', item.description || item.content || '',
      item.hashtags?.join('; ') || '', dateLabel(item),
      itemKind(item), ...(hasPlan ? [item.scheduledDate || '', item.scheduledTime || ''] : []),
    ]);
    return { content: [headers, ...rows].map(row => row.map(csvField).join(',')).join('\n'), mime: 'text/csv' };
  }
  if (format === 'txt') {
    const content = data.map(item =>
      `TOPIC: ${title(item)}
PLATFORM: ${item.platform || 'N/A'}
TONE: ${item.tone || 'N/A'}
TYPE: ${itemKind(item)}${item.type === 'schedule' ? '\nLOCAL SLOT: ' + item.scheduledDate + ' ' + item.scheduledTime : ''}

DESCRIPTION:
${item.description || item.content || 'N/A'}

HASHTAGS:
${item.hashtags?.join(' ') || 'N/A'}

CREATED: ${dateLabel(item, true)}

${'='.repeat(50)}

`
    ).join('');
    return { content, mime: 'text/plain' };
  }
  return { content: JSON.stringify(data, null, 2), mime: 'application/json' };
}

export { title, dateLabel, itemKind, exportFile };
