import { useEffect, useState } from 'react';

export function useSparkAI() {
  const [state, setState] = useState({ enabled: false, signIn: false });
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/ai/status', {
      credentials: 'same-origin', cache: 'no-store', signal: controller.signal, redirect: 'manual',
    }).then(async response => {
      if (controller.signal.aborted) return;
      if (response.status === 401 || response.type === 'opaqueredirect') {
        setState({ enabled: false, signIn: true });
      } else if (response.ok && response.headers.get('content-type')?.startsWith('application/json')) {
        const info = await response.json();
        if (!controller.signal.aborted && info.enabled === true) setState({ enabled: true, signIn: false });
      }
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  return state;
}

export async function requestSparkText(action, prompt, signal) {
  const response = await fetch('/api/ai/generate', {
    method: 'POST', credentials: 'same-origin', redirect: 'error', signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, prompt }),
  });
  if (response.status === 429) throw new Error('Too many requests. Try again in a minute.');
  if (response.status === 401) throw new Error('Sign in again to generate.');
  if (!response.ok) throw new Error('AI is temporarily unavailable.');
  const result = await response.json();
  if (typeof result.text !== 'string' || !result.text.trim()) throw new Error('No text was returned.');
  return result.text;
}
