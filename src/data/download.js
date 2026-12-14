// Keep the request in the user gesture. Some embedded browsers support blobs
// but block downloads silently, so the caller also offers a manual copy.
export function requestDownload(content, mime, filename) {
  let url;
  let link;
  try {
    link = document.createElement('a');
    if (!('download' in link) || typeof URL.createObjectURL !== 'function') return false;
    url = URL.createObjectURL(new Blob([content], { type: mime + ';charset=utf-8' }));
    link.href = url;
    link.download = filename;
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    return true;
  } catch {
    return false;
  } finally {
    link?.remove();
    if (url) setTimeout(() => URL.revokeObjectURL?.(url), 1000);
  }
}
