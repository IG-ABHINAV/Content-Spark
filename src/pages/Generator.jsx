import SwitchyardProof from '../components/SwitchyardProof';
import { DraftScale } from '../components/FreightManifest.jsx';
import { board, ticket } from '../data/dispatch.js';
import { readList, writeSaved } from '../data/records';
import { requestDownload } from '../data/download';
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, Check, ChevronDown, Copy, Download, History,
  LoaderCircle, RotateCcw, Save, SlidersHorizontal, X,
} from "lucide-react";
import { COFFEE_EXAMPLES, COFFEE_TOPIC } from "../data/coffee";
import { useTheme } from "../contexts/ThemeContext";
import "./Generator.css";

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";
const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();

const EMPTY_BRIEF = {
  topic: "", platform: "youtube", tone: "neutral",
  contentLength: "medium", targetAudience: "", language: "english",
};
const EMPTY_CONTENT = { titles: [], hashtags: [], description: "" };

const choices = {
  platform: ["YouTube", "Instagram", "TikTok", "Twitter", "LinkedIn", "Facebook"],
  tone: ["Neutral", "Funny", "Professional", "Exciting", "Casual", "Informative",
    "Inspirational", "Engaging", "Creative"],
  language: ["English", "Spanish", "French", "German", "Italian", "Portuguese",
    "Chinese", "Japanese", "Korean", "Arabic", "Hindi", "Russian"],
  contentLength: ["Short", "Medium", "Long"],
};

function briefFrom(data) {
  if (!data) return EMPTY_BRIEF;
  const brief = { ...EMPTY_BRIEF };
  for (const key of Object.keys(brief)) {
    if (typeof data[key] !== "string" || !data[key].trim()) continue;
    brief[key] = choices[key] ? data[key].toLowerCase() : data[key];
  }
  if (!brief.topic && typeof data.title === "string") brief.topic = data.title;
  return brief;
}

function contentFrom(data) {
  const strings = list => Array.isArray(list)
    ? list.filter(item => typeof item === "string" && item.trim())
    : [];
  return {
    titles: strings(data.titles),
    hashtags: strings(data.hashtags),
    description: typeof data.description === "string" ? data.description : "",
  };
}

function hasContent({ titles, hashtags, description }) {
  return Boolean(titles.length || hashtags.length || description.trim());
}

async function requestText(prompt, signal) {
  if (!apiKey) throw new Error("Live generation needs a Gemini API key.");
  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    signal,
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error.message);
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("No text was returned. Try another topic.");
  return text;
}

function parseContent(text) {
  const json = text.match(/\{[\s\S]*\}/);
  if (json) return contentFrom(JSON.parse(json[0]));
  // Also accept the plain-text headings used by older responses.
  const titles = (text.match(/titles?:?\s*\n*(.*\n.*\n.*)/i)?.[1] || "")
    .split("\n").map(line => line.replace(/^[-*\d.)\s]+/, "").trim()).filter(Boolean);
  const hashtags = text.match(/hashtags?:?\s*\n*((?:#[a-z0-9_]+(?:\s|,\s*|$)\n*)+)/i)?.[1]
    .match(/#[a-z0-9_]+/gi)?.slice(0, 5) || [];
  const description = text.match(/description:?\s*\n*((?:(?!titles|hashtags).+\n*)+)/i)?.[1].trim() || "";
  return { titles, hashtags, description };
}

function storeItem(brief, content, draft = false) {
  const storageKey = draft ? "savedDrafts" : "contentHistory";
  const list = readList(storageKey);
  const date = new Date().toISOString();
  const item = {
    id: Date.now().toString(), ...brief, ...content,
    ...(draft ? { type: "draft", savedAt: date } : { createdAt: date }),
  };
  list.unshift(item);
  writeSaved(storageKey, draft ? list : list.slice(0, 100));
  return draft && board(item, true) ? item.id : null;
}

function SelectField({ label, name, value, onChange }) {
  // Custom templates can supply a platform outside the six built-in choices.
  const options = choices[name];
  const custom = !options.some(option => option.toLowerCase() === value);
  return (
    <div className={`sg-field sg-${name}`}>
      <label htmlFor={name}>{label}</label>
      <div className="sg-select">
        <select id={name} name={name} value={value} onChange={onChange}>
          {custom && <option value={value}>{value}</option>}
          {options.map(option => <option key={option} value={option.toLowerCase()}>{option}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </div>
    </div>
  );
}

// The pressed-paper tickets are decorative. No WebGL, texture files or frame loop.
function ExampleTickets({ example, onOpen }) {
  return (
    <button className="sg-stage" type="button" onClick={onOpen}
      aria-label={`View ${example.name} example: ${COFFEE_TOPIC}`}>
      <span className="sg-stack" aria-hidden="true">
        <span className="sg-ticket sg-back" />
        <span className="sg-ticket sg-middle" />
        <span className="sg-ticket sg-front">
          <span className="sg-stub"><span>Content Spark</span><span>Sample</span></span>
          <svg viewBox="0 0 260 104" fill="none" width="260" height="104">
            <circle cx="174" cy="50" r="47" fill="#b34527" />
            <path d="M0 69C52 33 79 32 119 60C139 74 175 89 220 66L260 47V104H0Z" fill="#cb9873" />
            <path d="M0 86C65 70 108 84 137 76C191 61 196 37 260 30V104H0Z" fill="#33271f" />
            <path d="M24 104Q50 85 124 78Q169 74 180 64M119 104Q109 97 143 84Q178 72 180 64" fill="#f9efda"/>
            <path d="M73 104Q91 90 144 79Q175 73 180 64" stroke="#33271f" strokeWidth="3" />
            <path d="M20 21H72M36 28H92M201 17H250" stroke="#f9efda" strokeWidth="3" />
          </svg>
          <span className="sg-print">The first <i>pour.</i></span>
          <span className="sg-stub"><span>{example.name}</span><span className="sg-code" /></span>
        </span>
      </span>
      <span className="sg-caption">
        <span>View {example.name} example</span>
        <ArrowUpRight size={20} aria-hidden="true" />
      </span>
    </button>
  );
}

function Output({ brief, content, sample, onClose }) {
  const [feedback, setFeedback] = useState("");
  const [manual, setManual] = useState("");
  const [error, setError] = useState("");
  const { titles, hashtags, description } = content;
  const heading = sample ? "Example" : "Generated Content";
  const markdown = `# Content Spark ${heading}\n\nTopic: ${brief.topic}\nPlatform: ${brief.platform}\nTone: ${brief.tone}\n\n### Titles\n${titles.map(title => `- ${title}`).join("\n")}\n\n### Hashtags\n${hashtags.join(" ")}\n\n### Description\n${description}`;

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 2000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const copy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setManual("");
      setError("");
      setFeedback(key);
    } catch {
      setManual(text);
      setError("Clipboard access is blocked. Select the text to copy it manually.");
    }
  };

  const download = () => {
    const ok = requestDownload(markdown, "text/markdown", `content-${new Date().toISOString().slice(0, 10)}.md`);
    setError(ok ? "" : "Download unavailable. Use Copy all or select the text below.");
    setManual(ok ? "" : markdown);
  };

  const save = () => {
    try {
      const linked = storeItem(brief, content, true);
      setError(linked ? "" : "Draft saved in Depot. Could not attach a ticket.");
      setFeedback("draft");
    } catch {
      setError("Couldn’t save the draft on this device. Download a copy instead.");
    }
  };

  const copyIcon = key => feedback === key
    ? <Check aria-hidden="true" size={16} />
    : <Copy aria-hidden="true" size={16} />;

  return (
    <article className="sg-output">
      <div className="sg-row">
        <h2>{sample ? `${sample.name} example` : "Generated content"}</h2>
        {sample && <button type="button" className="sg-icon" onClick={onClose} aria-label="Close example"><X size={19} /></button>}
      </div>
      <p className="sg-note" dir="auto">{sample && "Prewritten sample · "}{brief.topic}</p>
      {titles.length > 0 && <>
        <h3>Titles</h3>
        <ol>
          {titles.map((title, index) => (
            <li className="sg-title" key={index}>
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <p dir="auto">{title}</p>
              <button className="sg-icon" type="button" aria-label={`Copy title ${index + 1}`}
                onClick={() => copy(title, `title-${index}`)}>{copyIcon(`title-${index}`)}</button>
            </li>
          ))}
        </ol>
      </>}
      {hashtags.length > 0 && <>
        <div className="sg-row sg-subhead">
          <h3>Hashtags</h3>
          <button className="sg-icon" type="button" aria-label="Copy all hashtags"
            onClick={() => copy(hashtags.join(" "), "tags")}>{copyIcon("tags")}</button>
        </div>
        <div className="sg-tags">
          {hashtags.map((tag, index) => (
            <button type="button" key={index} onClick={() => copy(tag, `tag-${index}`)}
              aria-label={`Copy ${tag}`}><span dir="auto">{tag}</span>{copyIcon(`tag-${index}`)}</button>
          ))}
        </div>
      </>}
      {description && <>
        <div className="sg-row sg-subhead">
          <h3>Description</h3>
          <button className="sg-icon" type="button" aria-label="Copy description"
            onClick={() => copy(description, "description")}>{copyIcon("description")}</button>
        </div>
        <p className="sg-description" dir="auto">{description}</p>
      </>}
      <div className="sg-actions">
        <button type="button" className="sg-button sg-primary" onClick={() => copy(markdown, "all")}>
          {copyIcon("all")}{feedback === "all" ? "Copied!" : "Copy all"}
        </button>
        {!sample && <button type="button" className="sg-button" onClick={save} disabled={feedback === "draft"}>
          <Save size={16} />{feedback === "draft" ? "Saved!" : "Save draft"}
        </button>}
        <button type="button" className="sg-button" onClick={download}><Download size={16} />Download</button>
      </div>
      <div className="sg-sr" role="status">{feedback && (feedback === "draft" ? "Draft saved" : "Copied")}</div>
      {error && <p className="sg-error" role="alert">{error}</p>}
      {manual && <textarea readOnly rows={6} aria-label="Draft text" dir="auto" value={manual}
        onFocus={event => event.currentTarget.select()} style={{ width: "100%" }} />}
      {!sample && <Link className="sg-link" to="/history"><History size={16} />View all history &amp; drafts</Link>}
    </article>
  );
}

export default function Generator() {
  const { colors } = useTheme();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [incoming, setIncoming] = useState(() => location.state?.railwayDraft);
  const [input, setInput] = useState(() => briefFrom(incoming || location.state?.exampleBrief));
  const [copy, setCopy] = useState(() => typeof incoming?.description === 'string' ? incoming.description :
    typeof incoming?.content === 'string' ? incoming.content : '');
  const [template, setTemplate] = useState(null);
  const [result, setResult] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [suggesting, setSuggesting] = useState(false);
  const topic = useRef(null);
  const output = useRef(null);
  const generation = useRef(null);
  const example = COFFEE_EXAMPLES.find(item => item.platform === input.platform) || COFFEE_EXAMPLES[0];
  // A sample follows the selected channel, never the user's private topic.
  // Editing a stored post retains its copy but uses the revised brief on save.
  const preview = result?.sample
    ? { sample: example, content: example, brief: { ...example, topic: COFFEE_TOPIC } }
    : { content: result?.content, brief: result?.brief || input };
  // Never send a prewritten sample or stale generated copy with a new brief.
  const post = result?.editing || result?.brief === input ? result.content : null;
  const prior = contentFrom(incoming || {});
  const cursor = saved && ticket()?.draft;
  const linked = cursor && cursor.id === saved ? cursor : null;
  const calendarPost = {
    title: post?.titles[0] || input.topic.trim(),
    content: copy.trim() || post?.description || input.topic.trim(),
    dispatchDraftId: linked && linked.topic === input.topic && linked.platform === input.platform ? linked.id : undefined,
    platform: input.platform,
    hashtags: (post?.hashtags || prior.hashtags).join(', '),
  };

  // The other pages pass records through storage. The landing example is route
  // state only: opening a brief must not initiate generation or suggestions.
  useEffect(() => {
    const keys = { template: "selectedTemplate", edit: "editContent", suggestion: "suggestionData" };
    for (const [flag, key] of Object.entries(keys)) {
      if (searchParams.get(flag) !== "true") continue;
      try {
        const record = JSON.parse(localStorage.getItem(key));
        if (!record || typeof record !== "object" || Array.isArray(record)) continue;
        if (flag === "template" && (typeof record.template?.title !== "string" || typeof record.name !== "string" || (record.description != null && typeof record.description !== "string"))) continue;
        if (flag !== "template" && typeof record.topic !== "string" && typeof record.title !== "string" && typeof record.description !== "string" && !Array.isArray(record.titles)) continue;
        const brief = briefFrom(record);
        if (flag === "template") {
          brief.topic = (record.template?.title || "").replace(/\[[^\]]+\]/g, "").trim();
          brief.platform = brief.platform.split("/")[0] || "youtube";
          setTemplate(record);
        }
        if (flag === "edit") {
          const content = contentFrom(record);
          if (hasContent(content)) setResult({ content, editing: true });
        }
        setInput(brief);
        setAdvanced(!!brief.targetAudience || brief.contentLength !== "medium");
        localStorage.removeItem(key);
      } catch {
        setError("Couldn’t open the saved brief. You can still start a new one.");
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (!query || !apiKey) return;
    const request = new AbortController();
    const timer = setTimeout(async () => {
      const prompt = `Suggest 3 related topics to "${query}" for content creation. Format as plain topics, each on a new line.`;
      try {
        const text = await requestText(prompt, request.signal);
        if (!request.signal.aborted) setSuggestions(text.split("\n").filter(s => s.trim()).slice(0, 3));
      } catch {
        if (!request.signal.aborted) setSuggestions([]);
      } finally {
        if (!request.signal.aborted) setSuggesting(false);
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [query]);

  useEffect(() => () => generation.current?.abort(), []);

  useEffect(() => {
    if (!result || result.editing) return;
    const panel = output.current;
    panel.focus({ preventScroll: true });
    const { top } = panel.getBoundingClientRect();
    const workspace = panel.closest(".cs-rail__workspace");
    if (workspace) {
      workspace.scrollBy({ top: top - workspace.getBoundingClientRect().top - 12 });
    } else if (top < 72 || top > window.innerHeight * 0.4) {
      panel.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
  }, [result]);

  function clearSuggestions(nextQuery = "") {
    setQuery(nextQuery);
    setSuggesting(Boolean(nextQuery));
    setSuggestions([]);
  }

  function change({ target: { name, value } }) {
    setInput(prev => ({ ...prev, [name]: value }));
    setSaved(false);
    setError("");
    clearSuggestions(apiKey && name === "topic" && value.trim().length > 3 ? value : "");
  }

  function reset() {
    generation.current?.abort();
    setIsGenerating(false);
    setInput(EMPTY_BRIEF);
    setCopy("");
    setIncoming(null);
    setTemplate(null);
    setResult(null);
    setError("");
    setSaved(false);
    setAdvanced(false);
    clearSuggestions();
    topic.current.focus();
  }

  function openSample() {
    clearSuggestions();
    setError("");
    setResult({ sample: true });
  }

  function validate() {
    clearSuggestions();
    if (input.topic.trim()) return true;
    setError("Please enter a topic.");
    topic.current.focus();
    return false;
  }

  function saveBrief() {
    if (!validate()) return;
    try {
      const source = post || (incoming ? prior : EMPTY_CONTENT);
      const linked = storeItem(input, {
        ...source,
        description: copy.trim() || post?.description || "",
        titles: post?.titles || (input.topic === incoming?.topic ? prior.titles : []),
      }, true);
      setSaved(linked || true);
      setError(linked ? "" : "Brief saved in Depot. Could not attach a ticket.");
    } catch {
      setError("Couldn’t save the brief on this device. Check your browser storage.");
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!apiKey) return saveBrief();
    if (isGenerating || !validate()) return;
    const request = new AbortController();
    generation.current = request;
    setIsGenerating(true);
    setError("");
    try {
      const languageInstruction = input.language !== "english" ? ` Write all content in ${input.language}.` : "";
      const prompt = `Create engaging content for a ${input.platform} post about "${input.topic}" with a ${input.tone} tone, ${input.contentLength} length, targeted at ${input.targetAudience || "general audience"}.${languageInstruction} Generate: 1. Three catchy titles (JSON array) 2. Five relevant hashtags (JSON array) 3. A compelling description (string). Format as JSON with keys: titles, hashtags, description.`;
      const text = await requestText(prompt, request.signal);
      if (request.signal.aborted) return;
      const content = parseContent(text);
      if (!hasContent(content)) throw new Error("No usable content was returned. Please try again.");
      setResult({ brief: input, content });
      setSaved(false);
      try {
        storeItem(input, content);
      } catch {
        setError("Content is ready, but saving to history failed. Download a copy instead.");
      }
    } catch (err) {
      if (!request.signal.aborted) setError(`Failed to generate: ${err.message}`);
    } finally {
      if (generation.current === request) setIsGenerating(false);
    }
  }

  return (
    <div className={`spark-generator ${colors.background}`}>
      <header className="sg-heading">
        <h1>Content <i>generator</i></h1>
        <div className="sg-links">
          <Link className="sg-link" to="/templates">Templates <ArrowUpRight size={16} /></Link>
          <Link className="sg-link" to="/history">History &amp; drafts <ArrowUpRight size={16} /></Link>
        </div>
      </header>
      <div className="sg-layout">
        <form className="sg-form" onSubmit={submit}>
          {template && <div className="sg-row sg-template">
            <div><strong>Template: {template.name}</strong><p>{template.description}</p></div>
            <button type="button" className="sg-icon" onClick={() => setTemplate(null)} aria-label="Dismiss template"><X size={18} /></button>
          </div>}
          <div className="sg-row">
            <label htmlFor="topic">Topic</label>
            <button type="button" className="sg-link" onClick={reset}><RotateCcw size={14} />Reset</button>
          </div>
          <fieldset disabled={isGenerating}>
            <div className="sg-topic" onKeyDown={e => {
              if (e.key === "Escape" && (query || suggestions.length)) {
                e.preventDefault();
                clearSuggestions();
              }
            }}
              onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) clearSuggestions(); }}>
              <textarea id="topic" name="topic" ref={topic} value={input.topic} rows={3} aria-required="true"
                aria-invalid={!!error && !input.topic.trim()} aria-describedby={error ? "sg-alert" : "sg-mode"}
                placeholder="What’s your next post about?" onChange={change} dir="auto" />
              {suggesting && <LoaderCircle aria-label="Loading related topics" size={17} className="sg-spin" />}
              {suggestions.length > 0 && <div className="sg-suggestions" onMouseDown={e => e.preventDefault()}>
                <div className="sg-row">
                  <strong>Related topics</strong>
                  <button type="button" className="sg-icon" aria-label="Close suggestions" onClick={() => clearSuggestions()}><X size={17} /></button>
                </div>
                {suggestions.map((suggestion, i) => <button type="button" key={i}
                  onClick={() => { setInput({ ...input, topic: suggestion }); setSaved(false); clearSuggestions(); topic.current.focus(); }}>
                  {suggestion}
                </button>)}
              </div>}
            </div>
            <label htmlFor="dispatch-copy">Draft text (optional)</label>
            <textarea id="dispatch-copy" rows={3} value={copy} dir="auto"
              style={{ width: '100%', border: '1px solid currentColor', borderRadius: 8, padding: 10, fontSize: '1rem' }}
              placeholder="Write your post locally. This text stays on this device."
              onChange={e => { setCopy(e.target.value); setSaved(false); }} />
            <DraftScale text={copy.trim() || post?.description || ''} platform={input.platform} />
            <div className="sg-fields">
              <SelectField name="platform" label="Platform" value={input.platform} onChange={change} />
              <SelectField name="tone" label="Tone" value={input.tone} onChange={change} />
              <SelectField name="language" label="Language" value={input.language} onChange={change} />
            </div>
            <button type="button" className="sg-fold" aria-expanded={advanced} aria-controls="sg-advanced"
              onClick={() => setAdvanced(!advanced)}>
              <SlidersHorizontal size={17} />Advanced options<ChevronDown size={17} />
            </button>
            <div id="sg-advanced" hidden={!advanced}>
              <div className="sg-fields">
                <SelectField name="contentLength" label="Content length" value={input.contentLength} onChange={change} />
                <div className="sg-field sg-audience">
                  <label htmlFor="targetAudience">Target audience</label>
                  <input id="targetAudience" name="targetAudience" placeholder="e.g. First-time creators"
                    value={input.targetAudience} onChange={change} />
                </div>
              </div>
            </div>
            <div className="sg-actions">
              {apiKey && <button className="sg-button sg-primary" type="submit">
                {isGenerating ? <>Generating… <LoaderCircle className="sg-spin" size={18} /></> : <>Generate now <ArrowRight size={18} /></>}
              </button>}
              <button type="button" className={`sg-button${apiKey ? "" : " sg-primary"}`}
                disabled={saved} onClick={saveBrief}>
                {saved ? <><Check size={17} />Brief saved</> : <><Save size={17} />Save brief</>}
              </button>
              {!result && <button type="button" className="sg-button sg-mobile-example" onClick={openSample}>
                View example <ArrowRight size={16} />
              </button>}
            </div>
          </fieldset>
          <p id="sg-mode" role="status" className="sg-note">
            {saved ? <>Saved in <Link to="/history">History &amp; drafts</Link> on this device. <Link to="/export" state={{ fromWalk: !!location.state?.fromWalk, railwayExport: { draftId: linked?.id } }}>Export content</Link></>
              : apiKey ? "Your topic is sent to Gemini for suggestions as you type."
              : "Preview mode. Save a brief or view a prewritten example. Live generation needs a Gemini API key."}
          </p>
          {input.topic.trim() && !isGenerating && (
            <Link className="sg-link" to="/calendar" state={{ railwaySchedule: calendarPost, fromWalk: !!location.state?.fromWalk }}>
              Plan in Calendar <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
          {error && <p id="sg-alert" role="alert" className="sg-error">{error}</p>}
        </form>
        <section className="sg-panel" aria-label="Content preview" tabIndex={-1} ref={output} aria-busy={isGenerating}>
          {isGenerating ? <div className="sg-pending" role="status"><LoaderCircle size={30} className="sg-spin" />Writing your post…</div>
            : result ? <Output key={preview.sample?.platform} {...preview} onClose={() => { setResult(null); topic.current.focus(); }} />
            : <ExampleTickets example={example} onOpen={openSample} />}
        </section>
      </div>
      <SwitchyardProof current={{
        ...input, description: copy.trim() || post?.description || '',
        titles: post?.titles || (input.topic === incoming?.topic ? prior.titles : []),
        hashtags: post?.hashtags || prior.hashtags,
      }} />
    </div>
  );
}
