import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ChevronDown, Footprints, Menu, X } from "lucide-react";
import SparkStage from "../components/SparkStage";
import { COFFEE_TOPIC, COFFEE_EXAMPLES } from "../data/coffee";
import "./spark-landing.css";

const tools = [
  ["/suggestions", "Idea", "Get suggestions"],
  ["/calendar", "Schedule", "Open the calendar"],
  ["/export", "Export", "Export your posts"],
  ["/templates", "Templates", "Browse templates"],
  ["/history", "Depot", "See history and drafts"],
  ["/insights", "Signal Tower", "View content insights"],
];

function Masthead({ onHome }) {
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef(null);
  const menu = useRef(null);

  useEffect(() => {
    if (!expanded) return;
    function closeOutside(event) {
      if (!menu.current?.contains(event.target)) setExpanded(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [expanded]);

  function dismiss(event) {
    if (expanded && event.key === "Escape") {
      setExpanded(false);
      trigger.current?.focus();
    }
  }

  return (
    <nav
      ref={menu}
      className="spark-mast"
      aria-label="Main navigation"
      onKeyDown={dismiss}
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
    >
      <Link className="spark-brand" to="/" aria-label="Content Spark railway overview"
        onClick={() => {
          setExpanded(false);
          onHome();
        }}>
        <svg viewBox="0 0 40 40" width="36" height="36" fill="#db3c13" aria-hidden="true">
          <path d="M17 1.8C20.4 15.8 21.3 16.8 34.5 20C21.3 23.2 20.4 24.2 17 38.2C13.6 24.2 12.7 23.2 0 20C12.7 16.8 13.6 15.8 17 1.8Z" />
          <circle cx="23" cy="5" r="2.75" />
          <circle cx="29" cy="31" r="2" />
        </svg>
        Content Spark
      </Link>
      <button
        className="spark-menu"
        type="button"
        aria-controls="studio-links"
        aria-expanded={expanded}
        aria-label={expanded ? "Close navigation" : "Open navigation"}
        ref={trigger}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <div id="studio-links" className="spark-links" data-expanded={expanded}>
        {tools.map(([path, name, description]) => (
          <Link key={path} to={path} title={description} onClick={() => setExpanded(false)}>
            {name}
          </Link>
        ))}
      </div>
      <Link to="/generator" className="spark-action spark-open" title="Open the Draft carriage">Open Studio</Link>
    </nav>
  );
}

function SampleSelect({ label, value, onChange, children }) {
  return (
    <label className="spark-choice">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={event => onChange(event.target.value)}>
        {children}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </label>
  );
}

// The sample is an alternate view of the same floating introduction. The
// train and its controls stay mounted so changing the brief never resets a trip.
function Introduction({ showSample, setShowSample }) {
  const [platform, setPlatform] = useState("youtube");
  const [part, setPart] = useState("titles");
  const sample = COFFEE_EXAMPLES.find(item => item.platform === platform);
  const toggle = useRef(null);

  function closeExample(event) {
    if (event.key === "Escape" && showSample) {
      setShowSample(false);
      toggle.current?.focus();
    }
  }

  return (
    <header className="spark-intro" data-sample={showSample} onKeyDown={closeExample}>
      <div hidden={showSample} className="spark-pitch">
        <h1>
          <span>Turn ideas into</span>{" "}
          <span>scheduled content</span>{" "}
          <span>with AI.</span>
        </h1>
        <p>Draft titles, descriptions and hashtags. Plan your week and export your posts.</p>
      </div>
      <div className="spark-actions">
        {!showSample && (
          <Link to="/generator" className="spark-action spark-create">
            Open Studio <ArrowRight aria-hidden="true" />
          </Link>
        )}
        <button
          ref={toggle}
          type="button"
          className="spark-toggle"
          aria-expanded={showSample}
          aria-controls="studio-example"
          onClick={() => setShowSample(!showSample)}
        >
          {showSample ? <><ArrowLeft size={16} aria-hidden="true" /> Back</> :
            <>See example <ArrowRight size={16} aria-hidden="true" /></>}
        </button>
        {!showSample && (
          <Link to="/explore" className="spark-action spark-explore spark-explore-mobile" title="Walk the railway in first or third person">
            <Footprints size={18} aria-hidden="true" /> Explore
          </Link>
        )}
      </div>
      <section id="studio-example" className="spark-example" hidden={!showSample} aria-label="Sample brief">
        <h1>The first pour.</h1>
        <p>A 30-second reel about brewing coffee by hand.</p>
        <div className="spark-choices">
          <SampleSelect label="Example channel" value={platform} onChange={setPlatform}>
            {COFFEE_EXAMPLES.map(item => (
              <option key={item.platform} value={item.platform}>{item.name}</option>
            ))}
          </SampleSelect>
          <SampleSelect label="Preview" value={part} onChange={setPart}>
            <option value="titles">Titles</option>
            <option value="description">Description</option>
            <option value="hashtags">Hashtags</option>
          </SampleSelect>
        </div>
        <div className="spark-copy" aria-live="polite" aria-atomic="true">
          {part === "titles" && <ol>{sample.titles.map(title => <li key={title}>{title}</li>)}</ol>}
          {part === "description" && <p>{sample.description}</p>}
          {part === "hashtags" && <p>{sample.hashtags.join(" ")}</p>}
        </div>
        <Link
          className="spark-action spark-try"
          to="/generator"
          state={{ exampleBrief: { topic: COFFEE_TOPIC, platform, tone: sample.tone } }}
        >
          Try this brief <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </header>
  );
}

function MissingStation() {
  return (
    <header className="spark-intro spark-missing">
      <h1><span className="sr-only">404: </span>Station not found.</h1>
      <p>This link doesn’t lead to a stop on the railway.</p>
      <Link className="spark-action" to="/" replace>
        <ArrowLeft size={18} aria-hidden="true" /> Back to the train
      </Link>
    </header>
  );
}

export default function Landing({ routeTool = null, notFound = false }) {
  const [showSample, setShowSample] = useState(false);

  return (
    <div className="spark-landing spark-hero">
      {!routeTool && <Masthead onHome={() => setShowSample(false)} />}
      <main id="main-content" tabIndex={-1}>
        {!routeTool && (notFound ? <MissingStation /> :
          <Introduction showSample={showSample} setShowSample={setShowSample} />)}
        {!routeTool && !notFound && (
          <Link to="/explore" className="spark-action spark-explore" title="Walk the railway in first or third person">
            <Footprints size={19} aria-hidden="true" /> Explore
          </Link>
        )}
        <SparkStage routeTool={routeTool} />
      </main>
    </div>
  );
}
