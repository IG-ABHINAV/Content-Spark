import SignalDesk from '../components/SignalDesk';
import { readCollection } from '../data/records';
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import "./StationTools.css";

function readReport() {
  const [posts, drafts, calendar] = ["contentHistory", "savedDrafts", "scheduledPosts"].map(readCollection);
  return {
    posts: posts.value, drafts: drafts.value, calendar: calendar.value,
    error: posts.damaged || drafts.damaged || calendar.damaged, updated: new Date(),
  };
}

function rank(items, label) {
  const counts = new Map();
  for (const item of items) {
    const name = label(item)?.trim();
    if (!name) continue;
    const id = name.toLowerCase();
    if (!counts.has(id)) counts.set(id, { name, count: 0 });
    counts.get(id).count++;
  }
  return Array.from(counts.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function Signals({ rows, title }) {
  const high = rows[0]?.count || 1;
  return (
    <div className="st-rule st-stack">
      <h2>{title}</h2>
      {rows.length === 0 && <p>No matching records for this period.</p>}
      {rows.map(({ name, count }) => (
        <div className="st-signal" key={name}>
          <div className="st-line st-between"><span className="st-flex" dir="auto">{name}</span><strong>{count}</strong></div>
          <div className="st-signal-track" aria-hidden="true"><i style={{ width: (count / high * 100) + "%" }} /></div>
        </div>
      ))}
    </div>
  );
}

export default function ContentInsights() {
  const { isDarkMode } = useTheme();
  const [report, setReport] = useState(readReport);
  const [range, setRange] = useState("30");
  const { state } = useLocation();
  const [tab, setTab] = useState(() => ["Activity", "Topics", "Platforms"].includes(state?.signal) ? state.signal : "Overview");

  useEffect(() => {
    const refresh = () => setReport(readReport());
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const start = new Date(report.updated);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - Number(range) + 1);
  const inRange = record => {
    if (range === "all") return true;
    const date = new Date(record.savedAt || record.createdAt || record.scheduledDate);
    return date >= start && date <= report.updated;
  };
  const posts = report.posts.filter(inRange);
  const drafts = report.drafts.filter(inRange);
  const entries = [...posts, ...drafts];
  const calendar = report.calendar.filter(inRange);
  const totals = [
    ["Generated", posts.length], ["Drafts", drafts.length],
    ["Scheduled", calendar.filter(item => item.status === "scheduled").length],
    ["Published", calendar.filter(item => item.status === "published").length],
  ];
  const hasData = entries.length + calendar.length > 0;

  return (
    <section className="station-tool st-stack" data-night={isDarkMode} aria-labelledby="tower-name">
      <header className="st-line st-between">
        <h1 id="tower-name">Signal Tower</h1>
        <button onClick={() => setReport(readReport())}><RefreshCw /> Refresh</button>
      </header>
      <div className="st-line st-between">
        <p className="st-small st-flex" role="status">This device only · {report.updated.toLocaleTimeString()}</p>
        <select style={{ width: "auto" }} aria-label="Reporting period" value={range}
          onChange={event => setRange(event.target.value)}>
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option><option value="365">Last year</option>
          <option value="all">All time</option>
        </select>
      </div>
      <div className="st-tabs" role="group" aria-label="Report">
        {["Overview", "Activity", "Topics", "Platforms"].map(name =>
          <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
        )}
      </div>
      {report.error && <p role="status">Showing available records only. Some local data couldn’t be read as-is.</p>}
      <>
        {tab === "Overview" && <>
          <div className="st-rule st-counter">
            {totals.map(([name, count]) => <div key={name}>
              <p className="st-figure">{String(count).padStart(2, "0")}</p>
              <p className="st-small">{name}</p>
            </div>)}
          </div>
          <p className="st-small">Generated posts and drafts count separately. Scheduled and published totals reflect the status you set on calendar entries created in this period.</p>
        </>}
        {tab === "Activity" && <Signals title="Calendar entries by status" rows={rank(calendar, item => item.status)} />}
        {tab === "Topics" && <Signals title="Topics in posts and drafts" rows={rank(entries, item => item.topic || item.title)} />}
        {tab === "Platforms" && <Signals title="Posts and drafts by platform" rows={rank(entries, item => item.platform)} />}
        {!hasData && <div className="st-rule st-stack">
          <h2>{report.posts.length + report.drafts.length + report.calendar.length
            ? "No activity in this period." : "Your first draft starts the count."}</h2>
          <div className="st-line">
            <Link className="st-key" to="/generator">Write a draft</Link>
            {range !== "all" && <button onClick={() => setRange("all")}>Show all time</button>}
          </div>
        </div>}
      </>
      <SignalDesk posts={report.calendar} refresh={() => setReport(readReport())} />
      <div className="st-links st-line">
        <Link to="/history">Open Depot</Link><Link to="/calendar">Calendar</Link><Link to="/suggestions">Idea Office</Link>
      </div>
    </section>
  );
}
