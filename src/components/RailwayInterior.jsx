import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Braces, FileText, Table2 } from 'lucide-react';
import { COFFEE_EXAMPLES, COFFEE_TOPIC } from '../data/coffee';
import './RailwayInterior.css';

const formats = [
  { value: 'csv', label: 'CSV', hint: 'Spreadsheet', icon: Table2 },
  { value: 'txt', label: 'TXT', hint: 'Plain text', icon: FileText },
  { value: 'json', label: 'JSON', hint: 'Structured data', icon: Braces },
];

function localDay(offset = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offset);
  const pair = (n) => String(n).padStart(2, '0');
  return [now.getFullYear(), pair(now.getMonth() + 1), pair(now.getDate())].join('-');
}

function Selector({ label, values, selected, onSelect, list = false }) {
  const name = useId();
  return (
    <fieldset className="cs-cabin__field">
      <legend>{label}</legend>
      <div className={list ? 'cs-cabin__list' : 'cs-cabin__keys'}>
        {values.map(({ value, label: text, hint, icon: Icon }) => (
          <label key={value}>
            <input type="radio" name={name} value={value}
              checked={selected === value} onChange={() => onSelect(value)} />
            <span>
              {Icon && <Icon size={16} aria-hidden="true" />}
              {text}
              {hint && <small>{hint}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Continue({ route, state, children }) {
  return (
    <Link className="cs-cabin__go" to={route} state={state}>
      {children} <ArrowRight size={17} aria-hidden="true" />
    </Link>
  );
}

// Keep the four previews in memory while changing carriages. Only the selected
// form goes to the destination, and only after the user follows its link.
export default function RailwayInterior({ activeStop }) {
  const [idea, setIdea] = useState(COFFEE_TOPIC);
  const [platform, setPlatform] = useState('youtube');
  const [part, setPart] = useState('title');
  const [draft, setDraft] = useState({
    title: COFFEE_EXAMPLES[0].titles[0],
    script: COFFEE_EXAMPLES[0].description,
  });
  const [date, setDate] = useState(() => localDay(1));
  const [time, setTime] = useState('09:00');
  const [format, setFormat] = useState('csv');
  const today = localDay();
  const sample = COFFEE_EXAMPLES.find((item) => item.platform === platform);
  const brief = (text) => ({ exampleBrief: { topic: text.trim(), platform, tone: sample.tone } });

  return (
    <div className="cs-cabin">
      {activeStop === 0 && (
        <>
          <h2>Start with a note</h2>
          <label className="cs-cabin__field">
            What’s your idea?
            <textarea rows={2} maxLength={500} value={idea} dir="auto"
              placeholder="Describe your next post" onChange={(e) => setIdea(e.target.value)} />
          </label>
          <Selector label="Channel" selected={platform} onSelect={setPlatform}
            values={COFFEE_EXAMPLES.map(({ platform: value, name }) => ({ value, label: name }))} />
          <Continue route="/generator" state={brief(idea)}>
            {idea.trim() ? 'Use this idea in Studio' : 'Open Studio'}
          </Continue>
        </>
      )}
      {activeStop === 1 && (
        <>
          <h2>Shape a draft</h2>
          <Selector label="Sample to edit" selected={part} onSelect={setPart}
            values={[{ value: 'title', label: 'Title' }, { value: 'script', label: 'Script' }]} />
          <label className="cs-cabin__field">
            {part === 'title' ? 'Headline' : 'Voiceover'}
            <textarea rows={3} dir="auto" value={draft[part]} placeholder="Write your own"
              onChange={(e) => setDraft({ ...draft, [part]: e.target.value })} />
          </label>
          <Continue route="/generator" state={brief(draft[part])}>
            {draft[part].trim() ? 'Use ' + part + ' as a brief' : 'Open Studio'}
          </Continue>
        </>
      )}
      {activeStop === 2 && (
        <>
          <h2>Choose a time</h2>
          <label className="cs-cabin__field">
            Posting date
            <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} />
          </label>
          <Selector label="Local time" selected={time} onSelect={setTime}
            values={['09:00', '13:00', '18:00'].map((value) => ({ value, label: value }))} />
          {date >= today && new Date(date + 'T' + time).getTime() > Date.now() ? (
            <Continue route="/calendar" state={{ railwaySchedule: { date, time } }}>Review in calendar</Continue>
          ) : <p role="status">Choose a future date and time.</p>}
        </>
      )}
      {activeStop === 3 && (
        <>
          <h2>Pack your content</h2>
          <Selector label="File format" selected={format} onSelect={setFormat} values={formats} list />
          <Continue route="/export" state={{ railwayExport: { format } }}>Choose items to export</Continue>
        </>
      )}
    </div>
  );
}
