import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { fillTemplate } from '../data/dispatch.js';

export default function TemplateProof({ item }) {
  const { state } = useLocation();
  const [values, set] = useState({});
  const template = item.template;
  const tokens = [...new Set([template.title, template.description, ...(template.hashtags || [])]
    .join('\n').match(/\[[^\]\n]+\]/g) || [])].map(item => item.slice(1,-1));
  const proof = fillTemplate(template, values);
  const draft = {
    topic: proof.title || item.name, titles: [proof.title || item.name], description: proof.description,
    hashtags: proof.hashtags, tone: item.tone,
    platform: item.platform === 'All Platforms' ? 'youtube' : item.platform?.split('/')[0] || 'youtube',
  };
  return (
    <details open={state?.board === item.category}>
      <summary>Packing Bench · Try this template</summary>
      <div className="st-stack">
        {tokens.map(token => <label key={token}>{token}
          <input value={Object.hasOwn(values, token) ? values[token] : ''} dir="auto" placeholder={'['+token+']'}
            onChange={event => set({ ...values, [token]: event.target.value })} />
        </label>)}
        <div className="st-rule st-stack">
          <strong dir="auto">{draft.topic}</strong>
          <p dir="auto" className="st-prose">{proof.description}</p>
          <p className="st-tag">{proof.hashtags.join(' ')}</p>
          <div><Link className="st-key" to="/generator" state={{ railwayDraft:draft, fromWalk:!!state?.fromWalk }}>Take proof to Draft</Link></div>
        </div>
      </div>
    </details>
  );
}
