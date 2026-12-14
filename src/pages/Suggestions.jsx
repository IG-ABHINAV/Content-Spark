import { board } from '../data/dispatch.js';
import { readList, writeSaved } from '../data/records';
import { useState } from 'react';
import { Bookmark, Copy, RefreshCw } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import './StationTools.css';

const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
const sampleIdeas = {
  trending: [
    {
      title: "AI-Generated Art Challenge",
      description: "Create content about AI art tools and showcase your creations",
      engagement_potential: 9,
      difficulty: "easy",
      suggested_hashtags: ["#AIArt", "#DigitalArt", "#CreativeAI", "#ArtChallenge"]
    },
    {
      title: "Remote Work Setup Tour",
      description: "Show your home office setup and productivity tips",
      engagement_potential: 8,
      difficulty: "easy",
      suggested_hashtags: ["#RemoteWork", "#HomeOffice", "#ProductivityTips", "#WorkFromHome"]
    },
    {
      title: "Sustainable Living Tips",
      description: "Share eco-friendly lifestyle changes and their impact",
      engagement_potential: 7,
      difficulty: "medium",
      suggested_hashtags: ["#SustainableLiving", "#EcoFriendly", "#ClimateAction", "#GreenLifestyle"]
    }
  ],
  personalized: [
    {
      title: "Your Content Creation Journey",
      description: "Share your personal story of becoming a content creator",
      engagement_potential: 8,
      difficulty: "easy",
      suggested_hashtags: ["#CreatorJourney", "#ContentCreator", "#MyStory", "#Inspiration"]
    }
  ],
  competitor: [
    {
      title: "Day in the Life Format",
      description: "Popular format showing your daily routine or work process",
      engagement_potential: 9,
      difficulty: "easy",
      suggested_hashtags: ["#DayInTheLife", "#BehindTheScenes", "#Routine", "#Lifestyle"]
    }
  ],
  hashtags: [
    {
      hashtag: "#ContentCreator",
      popularity: 95,
      category: "General",
      description: "Popular hashtag for all content creators"
    },
    {
      hashtag: "#Viral",
      popularity: 88,
      category: "Growth",
      description: "For content aiming to go viral"
    }
  ]
};

const Suggestions = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const { state } = useLocation();
  const [selectedCategory, setSelectedCategory] = useState(() =>
    ['trending', 'competitor', 'hashtags'].includes(state?.ideaMode) ? state.ideaMode : 'trending');
  const [selectedPlatform, setSelectedPlatform] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [generated, setGenerated] = useState({});
  const [failedCategory, setFailedCategory] = useState(null);
  const source = selectedPlatform + ':' + selectedCategory;
  const ideas = generated[source] ?? sampleIdeas[selectedCategory];
  const [message, setMessage] = useState('');
  const [bookmarks, setBookmarks] = useState(() => readList('bookmarkedSuggestions'));
  const categories = { trending: 'Trending', personalized: 'For you', competitor: 'Formats', hashtags: 'Hashtags' };
  const platforms = ['Instagram', 'LinkedIn', 'Twitter', 'TikTok', 'YouTube'];

  // Browsing examples or switching categories never sends content history.
  const generateSuggestions = async () => {
    if (!apiKey || isLoading) return;
    setFailedCategory(null);
    setIsLoading(true);
    try {
      const userInterests = selectedCategory === 'personalized'
        ? extractUserInterests(readList('contentHistory'))
        : [];

      let prompt = '';
      switch (selectedCategory) {
        case 'trending':
          prompt = `Generate 8 trending content topics for ${selectedPlatform === 'all' ? 'social media' : selectedPlatform}. Focus on current viral trends, popular challenges, and hot topics that are getting high engagement. Format as JSON array with objects containing: title, description, engagement_potential (1-10), difficulty (easy/medium/hard), and suggested_hashtags array.`;
          break;
        case 'personalized':
          prompt = `Based on these user interests: ${userInterests.join(', ') || 'general content creation'}, suggest 8 personalized content ideas for ${selectedPlatform === 'all' ? 'social media' : selectedPlatform}. Make them specific and actionable. Format as JSON array with objects containing: title, description, engagement_potential (1-10), difficulty (easy/medium/hard), and suggested_hashtags array.`;
          break;
        case 'competitor':
          prompt = `Generate 8 content ideas inspired by successful competitor strategies for ${selectedPlatform === 'all' ? 'social media' : selectedPlatform}. Focus on proven formats and topics that perform well. Format as JSON array with objects containing: title, description, engagement_potential (1-10), difficulty (easy/medium/hard), and suggested_hashtags array.`;
          break;
        case 'hashtags':
          prompt = `Generate 20 trending hashtags for ${selectedPlatform === 'all' ? 'social media' : selectedPlatform} content creators. Include popularity score (1-100) and category. Format as JSON array with objects containing: hashtag, popularity, category, and description.`;
          break;
      }

      const response = await fetch(
        `${GEMINI_API_URL}?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      const data = await response.json();
      if (data.error) throw new Error(data.error.message);

      const text = data.candidates[0].content.parts[0].text;
      const jsonMatch = text.match(/\[[\s\S]*\]/);

      const results = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
      const usable = results.filter(item => {
        const label = selectedCategory === 'hashtags' ? item?.hashtag : item?.title;
        return typeof label === 'string' && label.trim() && typeof item.description === 'string';
      });
      if (!usable.length) throw new Error('No suggestions available');
      setGenerated(prev => ({ ...prev, [source]: usable }));
    } catch {
      // Keep the existing cards visible instead of presenting samples as new results.
      setFailedCategory(source);
    } finally {
      setIsLoading(false);
    }
  };

  const extractUserInterests = (history) => {
    const topics = history.slice(0, 10).map(item => item.topic || '').filter(topic => topic);
    const uniqueTopics = [...new Set(topics)];
    return uniqueTopics.slice(0, 5);
  };

  const openSuggestion = (suggestion) => {
    // Store the suggestion data for use in generator
    const suggestionData = {
      topic: suggestion.title,
      platform: selectedPlatform === 'all' ? 'instagram' : selectedPlatform,
      tone: selectedPlatform === 'linkedin' ? 'professional' : 'casual',
      description: suggestion.description,
      hashtags: suggestion.suggested_hashtags || []
    };

    try {
      localStorage.setItem('suggestionData', JSON.stringify(suggestionData));
      board(suggestionData);
      navigate('/generator?suggestion=true', { state: { fromWalk: !!state?.fromWalk, railwayDraft: suggestionData } });
    } catch {
      setMessage('Couldn’t open the idea. Copy it to the generator instead.');
    }
  };

  function toggleBookmark(key) {
    const next = bookmarks.includes(key) ? bookmarks.filter(id => id !== key) : [...bookmarks, key];
    try {
      writeSaved('bookmarkedSuggestions', next);
      setBookmarks(next);
      setMessage('');
    } catch {
      setMessage('Couldn’t save the bookmark on this device.');
    }
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied to clipboard.');
    } catch {
      setMessage('Select the text to copy it manually.');
    }
  }

  return (
    <section className="station-tool st-stack" data-night={isDarkMode} aria-labelledby="ideas-name">
      <header className="st-line st-between">
        <h1 id="ideas-name">Idea Office</h1>
        <select style={{ width: "auto" }} aria-label="Platform" value={selectedPlatform}
          onChange={event => { setMessage(''); setSelectedPlatform(event.target.value); }}>
          <option value="all">All platforms</option>
          {platforms.map(platform => <option key={platform} value={platform.toLowerCase()}>{platform}</option>)}
        </select>
      </header>
      <form className="st-line st-rule" onSubmit={event => {
        event.preventDefault();
        const topic = String(new FormData(event.currentTarget).get('idea') || '').trim();
        if (!topic) return setMessage('Enter an idea to begin.');
        const railwayDraft = { topic, platform: selectedPlatform === 'all' ? 'instagram' : selectedPlatform };
        if (!board(railwayDraft)) return setMessage('Could not save this ticket. Check device storage.');
        navigate('/generator', { state: { railwayDraft, fromWalk: !!state?.fromWalk } });
      }}>
        <label className="st-flex">Your idea<input required name="idea" placeholder="A story worth telling" dir="auto" /></label>
        <button type="submit" className="st-key">Issue ticket</button>
      </form>
      <div className="st-tabs" role="group" aria-label="Suggestion category">
        {Object.entries(categories).map(([key, name]) => (
          <button key={key} aria-pressed={selectedCategory === key}
            onClick={() => { setSelectedCategory(key); setMessage(''); }}>{name}</button>
        ))}
      </div>
      <div className="st-line st-between">
        <p id="suggestions-source" className="st-small st-flex" role="status">
          {!apiKey ? 'Sample ideas. AI refresh is off in this preview.' :
            generated[source] ? 'AI suggestions, not live trend data.' : 'Sample ideas. Refresh for AI suggestions.'}
        </p>
        <button disabled={!apiKey || isLoading} onClick={generateSuggestions} aria-describedby="suggestions-source">
          <RefreshCw /> {isLoading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      {message && <p className="st-small" role="status">{message}</p>}
      {failedCategory === source && <p className="st-issue" role="alert">Couldn’t refresh. Your previous ideas are still here.</p>}
      <div className="st-board">
        {ideas.map((idea, index) => {
          const isTag = selectedCategory === 'hashtags';
          const title = isTag ? idea.hashtag : idea.title;
          const id = generated[source] ? source + ':' + title : selectedCategory + '-' + index;
          const tags = Array.isArray(idea.suggested_hashtags) ? idea.suggested_hashtags.filter(tag => typeof tag === 'string') : [];
          return (
            <article className="st-rule st-stack" key={id}>
              <div className="st-line">
                <div className="st-flex">
                  <h2 dir="auto"><span className="st-stub" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{title}</h2>
                  <p dir="auto">{idea.description}</p>
                </div>
                <button className="st-icon" aria-pressed={bookmarks.includes(id)} aria-label={'Bookmark ' + title}
                  onClick={() => toggleBookmark(id)}><Bookmark /></button>
              </div>
              {!!tags.length && <p className="st-tag">{tags.join(' ')}</p>}
              <div className="st-line">
                {!isTag && <button className="st-key" onClick={() => openSuggestion({ ...idea, suggested_hashtags: tags })}>Use suggestion</button>}
                <button onClick={() => copy(title)} aria-label={'Copy ' + title}><Copy /> Copy</button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="st-links st-line">
        <Link to="/calendar">Calendar</Link><Link to="/history">Depot</Link><Link to="/templates">Template Shed</Link>
      </div>
    </section>
  );
};

export default Suggestions;
