import SwitchyardProof from '../components/SwitchyardProof';
import { board, refreshTicket } from '../data/dispatch.js';
import { readList, writeSaved } from '../data/records';
import RevisionCounter from '../components/RevisionCounter.jsx';
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Copy, Pencil, Trash2 } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import "./StationTools.css";

const channels = ["YouTube", "Instagram", "TikTok", "Twitter", "LinkedIn", "Facebook"];

function itemTitle(item) {
  return item.topic || item.title || item.titles?.[0] || "Untitled";
}

function itemTime(item) {
  return Date.parse(item.savedAt || item.createdAt) || 0;
}

function copyText(item) {
  const titles = item.titles?.length ? item.titles.join("\n") : itemTitle(item);
  return [titles, item.description, item.hashtags?.join(" ")].filter(Boolean).join("\n\n");
}

export default function ContentHistory() {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const [history, setHistory] = useState(() => readList("contentHistory"));
  const [drafts, setDrafts] = useState(() => readList("savedDrafts"));
  const [bookmarks, setBookmarks] = useState(() => readList("bookmarkedContent"));
  const { state } = useLocation();
  const [tab, setTab] = useState(() => ["drafts", "history"].includes(state?.drawer)
    ? state.drawer : !history.length && drafts.length ? "drafts" : "history");;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [removing, setRemoving] = useState(null);
  const [message, setMessage] = useState("");

  const isDraft = tab === "drafts";
  const items = isDraft ? drafts : history;
  const query = search.trim().toLowerCase();
  const visible = items.filter(item => {
    if (filter === "bookmarked" && !bookmarks.includes(item.id)) return false;
    if (!["all", "bookmarked"].includes(filter) && item.platform?.toLowerCase() !== filter) return false;
    return [item.topic, item.title, item.titles, item.description, item.hashtags]
      .join(" ").toLowerCase().includes(query);
  }).sort((a, b) => {
    if (sort === "title") return itemTitle(a).localeCompare(itemTitle(b));
    return (sort === "oldest" ? 1 : -1) * (itemTime(a) - itemTime(b));
  });

  function save(key, value) {
    try {
      if (Array.isArray(value)) writeSaved(key, value);
      else localStorage.setItem(key, JSON.stringify(value));
      setMessage("");
      return true;
    } catch {
      setMessage("Couldn’t save on this device. Copy your work instead.");
      return false;
    }
  }

  function bookmark(id) {
    const next = bookmarks.includes(id) ? bookmarks.filter(key => key !== id) : [...bookmarks, id];
    if (save("bookmarkedContent", next)) setBookmarks(next);
  }

  function remove(id) {
    const next = items.filter(item => item.id !== id);
    if (!save(isDraft ? "savedDrafts" : "contentHistory", next)) return;
    if (isDraft) { setDrafts(next); refreshTicket(); }
    else setHistory(next);
    if (bookmarks.includes(id)) bookmark(id);
    setRemoving(null);
  }

  function saveDraft(item) {
    const savedAt = new Date().toISOString();
    const copy = { ...item, savedAt, type: "draft", id: "draft-" + Date.now() };
    const next = [copy, ...drafts];
    if (save("savedDrafts", next)) {
      setDrafts(next);
      setMessage("Saved to Drafts.");
    }
  }

  async function copy(item) {
    try {
      await navigator.clipboard.writeText(copyText(item));
      setMessage("Copied to clipboard.");
    } catch {
      setMessage("Clipboard unavailable. Open the text and select it to copy.");
    }
  }

  function edit(item) {
    if (save("editContent", item)) navigate("/generator?edit=true");
  }

  function changeTab(next) {
    setTab(next);
    setRemoving(null);
    setMessage("");
  }

  return (
    <section className="station-tool st-stack" data-night={isDarkMode} aria-labelledby="depot-name">
      <header className="st-line st-between">
        <h1 id="depot-name">Depot</h1>
        <Link className="st-key" to="/generator"><Pencil /> New post</Link>
      </header>
      <RevisionCounter drafts={drafts} history={history} setDrafts={setDrafts} />
      <div className="st-pair" role="group" aria-label="Stored work">
        <button aria-pressed={!isDraft} onClick={() => changeTab("history")}>History · {history.length}</button>
        <button aria-pressed={isDraft} onClick={() => changeTab("drafts")}>Drafts · {drafts.length}</button>
      </div>
      {isDraft && <SwitchyardProof drafts={drafts} />}
      {!!items.length && (
        <div className="st-controls">
          <input type="search" aria-label="Search content" placeholder="Search content" value={search}
            onChange={event => setSearch(event.target.value)} />
          <select aria-label="Filter content" value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">All platforms</option>
            <option value="bookmarked">Bookmarked</option>
            {channels.map(name => <option key={name} value={name.toLowerCase()}>{name}</option>)}
          </select>
          <select aria-label="Sort content" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="title">By title</option>
          </select>
        </div>
      )}
      {message && <p className="st-small" role="status">{message}</p>}
      {!visible.length ? (
        <div className="st-stack st-rule">
          {items.length ? <>
            <h2>No matches in {isDraft ? "drafts" : "history"}.</h2>
            <div><button onClick={() => { setSearch(""); setFilter("all"); }}>Clear filters</button></div>
          </> : <>
            <h2>{isDraft ? "No drafts yet." : "No posts in history yet."}</h2>
            <p>{isDraft ? "Save a brief in the generator to pick it up here." : "Generated posts appear here. Drafts are stored separately on this device."}</p>
          </>}
        </div>
      ) : (
        <div className="st-board">
          {visible.map((item, index) => (
            <article className="st-rule st-stack" key={item.id}>
              <div className="st-line">
                <div className="st-flex">
                  <p className="st-ref">{[item.platform, item.tone, itemTime(item) && new Date(itemTime(item)).toLocaleDateString()].filter(Boolean).join(" · ")}</p>
                  <h2 dir="auto"><span aria-hidden="true" className="st-stub">{String(index + 1).padStart(2, "0")}</span>{itemTitle(item)}</h2>
                </div>
                <button className="st-icon" aria-label={"Bookmark " + itemTitle(item)}
                  aria-pressed={bookmarks.includes(item.id)} onClick={() => bookmark(item.id)}><Bookmark /></button>
              </div>
              <details>
                <summary>Read full text</summary>
                <p className="st-prose" dir="auto">{copyText(item)}</p>
              </details>
              <div className="st-line">
                {removing === item.id ? <>
                  <p className="st-small">Remove this {isDraft ? "draft" : "post"}?</p>
                  <button onClick={() => setRemoving(null)}>Cancel</button>
                  <button className="st-warn" onClick={() => remove(item.id)}>Delete</button>
                </> : <>
                  <button className="st-key" onClick={() => edit(item)}><Pencil /> Edit</button>
                  {isDraft && <button onClick={() => {
                    if (!board(item, true)) return setMessage('Could not reopen this ticket.');
                    navigate('/generator', { state: { railwayDraft: item, fromWalk: !!state?.fromWalk } });
                  }}>Resume ticket</button>}
                  {!isDraft && <button onClick={() => saveDraft(item)}>Save draft</button>}
                  <button className="st-icon" aria-label={"Copy " + itemTitle(item)} onClick={() => copy(item)}><Copy /></button>
                  <button className="st-icon" aria-label={"Delete " + itemTitle(item)} onClick={() => setRemoving(item.id)}><Trash2 /></button>
                </>}
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="st-links st-line">
        <Link to="/templates">Template Shed</Link><Link to="/export">Export content</Link>
      </div>
    </section>
  );
}
