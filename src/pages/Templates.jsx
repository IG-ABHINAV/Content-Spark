import TemplateProof from '../components/TemplateProof';
import { readList as load, writeSaved } from '../data/records';
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Copy, Plus, Trash2 } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import "./StationTools.css";

const categories = {
  business: "Business", lifestyle: "Lifestyle", tech: "Technology",
  entertainment: "Entertainment", photography: "Photography", fitness: "Fitness",
};

const samples = [
  {
    id: 1, name: "Product Launch Announcement", category: "business",
    description: "Introduce a new product or service.", platform: "All Platforms", tone: "Professional",
    template: {
      title: "Introducing [product name]: a new way to [benefit]",
      description: "We built [product] for [audience]. Instead of [old routine], you can now [new action]. Try it at [link].",
      hashtags: ["#ProductLaunch", "#NewProduct", "#BehindTheBuild"],
    },
    rating: 4.9, uses: 12500,
  },
  {
    id: 2, name: "Behind the Scenes Content", category: "lifestyle",
    description: "Walk your audience through the work.", platform: "Instagram/TikTok", tone: "Casual",
    template: {
      title: "Behind the scenes: how I make [finished piece]",
      description: "You’ve seen [finished piece]. Here’s the step I had to redo [number] times, and the tiny change that made it work.",
      hashtags: ["#BehindTheScenes", "#DayInTheLife", "#CreativeProcess"],
    },
    rating: 4.8, uses: 8300,
  },
  {
    id: 3, name: "Tutorial/How-To Guide", category: "tech",
    description: "Teach a skill in small steps.", platform: "YouTube/LinkedIn", tone: "Informative",
    template: {
      title: "How to [skill] in [time frame]",
      description: "Start with [tool]. First, [step one]. Next, [step two]. If [common issue] comes up, check [fix]. You’re done when [result].",
      hashtags: ["#Tutorial", "#HowTo", "#Learn"],
    },
    rating: 4.9, uses: 15200,
  },
];

function TemplateForm({ onSave, onClose }) {
  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const field = name => String(values.get(name) || "").trim();
    for (const key of ["name", "body"]) {
      if (field(key)) continue;
      const input = event.currentTarget.elements.namedItem(key);
      input.setCustomValidity("Enter text, not just spaces.");
      input.reportValidity();
      return;
    }
    onSave({
      id: "custom-" + Date.now(), name: field("name"), description: field("description"),
      category: field("category"), platform: field("platform") || "All Platforms", tone: field("tone"),
      template: {
        title: field("title") || field("name"), description: field("body"),
        hashtags: field("tags").split(",").map(tag => tag.trim()).filter(Boolean),
      },
      rating: 0, uses: 0, isCustom: true, createdAt: new Date().toISOString(),
    });
  }

  return (
    <form className="st-rule st-stack" onSubmit={submit}>
      <h2>Create custom template</h2>
      <label>Template name<input autoFocus required name="name" onInput={event => event.currentTarget.setCustomValidity("")} placeholder="Weekly update" /></label>
      <label>Template title<input name="title" placeholder="This week in [topic]" /></label>
      <label>Content template<textarea required name="body" onInput={event => event.currentTarget.setCustomValidity("")} rows={3} placeholder="Start with [headline], then add [next step]." /></label>
      <div className="st-pair">
        <label>Category<select name="category">
          {Object.entries(categories).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select></label>
        <label>Tone<select name="tone">
          {["Professional", "Casual", "Exciting", "Informative", "Inspirational", "Creative"].map(tone => <option key={tone}>{tone}</option>)}
        </select></label>
      </div>
      <label>Platform<input name="platform" placeholder="All Platforms" /></label>
      <label>Description<input name="description" placeholder="When would you use this?" /></label>
      <label>Hashtags, comma-separated<input name="tags" placeholder="#update, #news" /></label>
      <div className="st-line">
        <button className="st-key" type="submit">Create template</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

export default function Templates() {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [custom, setCustom] = useState(() => load("customTemplates"));
  const [bookmarks, setBookmarks] = useState(() => load("bookmarkedTemplates"));
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const { state } = useLocation();
  const [category, setCategory] = useState(() => Object.keys(categories).includes(state?.board) ? state.board : "all");
  const [sort, setSort] = useState("recent");
  const [message, setMessage] = useState("");
  const [removing, setRemoving] = useState(null);

  const comparators = {
    recent: (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
    alphabetical: (a, b) => a.name.localeCompare(b.name),
    popular: (a, b) => Number(b.uses) - Number(a.uses),
    rating: (a, b) => b.rating - a.rating,
  };
  const visible = [...custom, ...samples].filter(item => {
    if (category === "saved" && !bookmarks.includes(item.id)) return false;
    if (category === "custom" && !item.isCustom) return false;
    if (categories[category] && category !== item.category) return false;
    return [item.name, item.description, item.platform, item.template.title]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase());
  }).sort(comparators[sort]);

  function save(key, item) {
    try {
      if (Array.isArray(item)) writeSaved(key, item);
      else localStorage.setItem(key, JSON.stringify(item));
      setMessage("");
      return true;
    } catch {
      setMessage("Couldn’t save on this device. Copy the template instead.");
      return false;
    }
  }

  function bookmark(id) {
    const next = bookmarks.includes(id) ? bookmarks.filter(key => key !== id) : [...bookmarks, id];
    if (save("bookmarkedTemplates", next)) setBookmarks(next);
  }

  function clear() {
    setQuery("");
    setCategory("all");
    setSort("recent");
  }

  function create(item) {
    const next = [item, ...custom];
    if (save("customTemplates", next)) {
      setCustom(next);
      clear();
      setCreating(false);
      setMessage("Template saved on this device.");
    }
  }

  function remove(id) {
    const next = custom.filter(item => item.id !== id);
    if (!save("customTemplates", next)) return;
    setCustom(next);
    if (bookmarks.includes(id)) bookmark(id);
    setRemoving(null);
  }

  async function copy(template) {
    try {
      await navigator.clipboard.writeText([template.title, template.description, template.hashtags?.join(" ")].filter(Boolean).join("\n\n"));
      setMessage("Copied to clipboard.");
    } catch {
      setMessage("Open the full template to copy the text manually.");
    }
  }

  function openTemplate(item) {
    const selected = {
      ...item, platform: item.platform === "All Platforms" ? "YouTube" : item.platform,
      template: { ...item.template, title: item.template.title || item.name },
    };
    if (save("selectedTemplate", selected)) navigate("/generator?template=true");
  }

  return (
    <section className="station-tool st-stack" data-night={isDarkMode} aria-labelledby="shed-name">
      <header className="st-line st-between">
        <h1 id="shed-name">Template Shed</h1>
        {!creating && <button className="st-key" onClick={() => { setMessage(""); setCreating(true); }}><Plus /> New template</button>}
      </header>
      {message && <p className="st-small" role="status">{message}</p>}
      {creating ? <TemplateForm onSave={create} onClose={() => setCreating(false)} /> : <>
        <div className="st-controls">
          <input type="search" aria-label="Search templates" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search templates" />
          <select aria-label="Template category" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="all">All templates</option><option value="saved">Bookmarked</option>
            <option value="custom">My templates</option>
            {Object.entries(categories).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
          <select aria-label="Template order" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="recent">Newest first</option><option value="alphabetical">A to Z</option>
            <option value="popular">Sample popularity</option><option value="rating">Sample rating</option>
          </select>
        </div>
        <div className="st-board">
          {visible.length === 0 && <div className="st-line st-rule st-between"><p>No matching templates.</p><button onClick={clear}>Clear filters</button></div>}
          {visible.map(item => (
            <article className="st-rule st-stack" key={item.id}>
              <div className="st-line">
                <div className="st-flex">
                  <p className="st-ref">{item.isCustom ? "Custom" : "Sample"} · {item.platform} · {item.tone}</p>
                  <h2>{item.name}</h2>
                </div>
                <button className="st-icon" aria-pressed={bookmarks.includes(item.id)}
                  aria-label={"Bookmark " + item.name} onClick={() => bookmark(item.id)}><Bookmark /></button>
              </div>
              <p dir="auto">{item.template.title || item.name}</p>
              <details>
                <summary>Full template</summary>
                {item.description && <p className="st-small">{item.description}</p>}
                <p className="st-prose" dir="auto">{item.template.description}</p>
                <p className="st-tag">{item.template.hashtags?.join(" ")}</p>
              </details>
              <TemplateProof item={item} />
              <div className="st-line">
                {removing === item.id ? <>
                  <p className="st-small">Remove template?</p>
                  <button onClick={() => setRemoving(null)}>Cancel</button>
                  <button className="st-warn" onClick={() => remove(item.id)}>Delete</button>
                </> : <>
                  <button className="st-key" onClick={() => openTemplate(item)}>Use template</button>
                  <button className="st-icon" aria-label={"Copy " + item.name} onClick={() => copy(item.template)}><Copy /></button>
                  {item.isCustom && <button className="st-icon" aria-label={"Delete " + item.name} onClick={() => setRemoving(item.id)}><Trash2 /></button>}
                </>}
              </div>
            </article>
          ))}
        </div>
        <div className="st-links st-line">
          <Link to="/generator">Write a post</Link><Link to="/history">Depot</Link><Link to="/insights">Signal Tower</Link>
        </div>
      </>}
    </section>
  );
}
