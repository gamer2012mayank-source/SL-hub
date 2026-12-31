import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Menu, ArrowUpRight, Heart, Bookmark, PenLine,
  ChevronRight, Sun, Moon, Sparkles, Flame, Layers, X,
  LogIn, LogOut, Check, Shield, Send
} from 'lucide-react';
import './style.css';

const CATEGORIES = [
  'All', 'Technology', 'Gaming', 'Anime',
  'Education', 'Entertainment', 'Lifestyle'
];

const API = import.meta.env.VITE_API_URL || '';

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('slhub_token');
  const response = await fetch(`${API}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.message || 'Something went wrong.');
  }
  return data;
}

function formatArticle(article) {
  const colors = ['blue', 'purple', 'pink', 'green', 'orange', 'cyan'];
  const category = article.category || 'Other';
  const colorIndex = Math.max(
    0,
    CATEGORIES.indexOf(category) - 1
  ) % colors.length;

  return {
    id: article._id || article.id,
    cat: category,
    title: article.title || 'Untitled story',
    desc: article.excerpt || '',
    content: article.content || '',
    author: article.author?.name || article.authorName || 'SLHUB Writer',
    date: article.createdAt
      ? new Date(article.createdAt).toLocaleDateString()
      : '',
    tag: article.tags?.[0] || 'Community story',
    emoji: '✦',
    color: colors[colorIndex]
  };
}

function readLocalArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [dark, setDark] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState([]);
  const [active, setActive] = useState(null);

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('slhub_user') || 'null');
    } catch {
      return null;
    }
  });

  const [saved, setSaved] = useState(() => readLocalArray('slhub_saved'));
  const [liked, setLiked] = useState(() => readLocalArray('slhub_liked'));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [showAuth, setShowAuth] = useState(false);
  const [showWrite, setShowWrite] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [pending, setPending] = useState([]);
  const [showAdmin, setShowAdmin] = useState(false);

  const [auth, setAuth] = useState({
    name: '',
    email: '',
    password: ''
  });

  const [draft, setDraft] = useState({
    title: '',
    category: 'Technology',
    excerpt: '',
    content: ''
  });

  async function loadPosts() {
    setLoading(true);
    try {
      const data = await apiRequest('/articles');
      const articles = Array.isArray(data)
        ? data
        : Array.isArray(data.articles)
          ? data.articles
          : [];
      setPosts(articles.map(formatArticle));
    } catch (error) {
      setNotice(error.message);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadPending() {
    if (user?.role !== 'admin') return;
    try {
      const data = await apiRequest('/admin/pending');
      setPending(Array.isArray(data) ? data : data.articles || []);
    } catch (error) {
      setNotice(error.message);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') loadPending();
    else setPending([]);
  }, [user]);

  useEffect(() => {
    localStorage.setItem('slhub_saved', JSON.stringify(saved));
  }, [saved]);

  useEffect(() => {
    localStorage.setItem('slhub_liked', JSON.stringify(liked));
  }, [liked]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return posts.filter((post) => {
      const categoryMatch =
        category === 'All' ||
        post.cat.toLowerCase() === category.toLowerCase();

      const searchMatch =
        !term ||
        `${post.title} ${post.desc} ${post.cat} ${post.author}`
          .toLowerCase()
          .includes(term);

      return categoryMatch && searchMatch;
    });
  }, [posts, category, query]);

  function toggleItem(list, setter, id) {
    setter((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function openLogin() {
    setAuthMode('login');
    setShowAuth(true);
  }

  function openWrite() {
    if (!user) {
      openLogin();
      setNotice('Please sign in before submitting a story.');
      return;
    }
    setShowWrite(true);
  }

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);

    try {
      const endpoint = authMode === 'login'
        ? '/auth/login'
        : '/auth/register';

      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(auth)
      });

      if (authMode === 'register') {
        setNotice(data.message || 'Account created. Please sign in.');
        setAuthMode('login');
        setAuth((current) => ({ ...current, password: '' }));
      } else {
        if (!data.token || !data.user) {
          throw new Error('The server did not return a valid login session.');
        }

        localStorage.setItem('slhub_token', data.token);
        localStorage.setItem('slhub_user', JSON.stringify(data.user));
        setUser(data.user);
        setShowAuth(false);
        setAuth({ name: '', email: '', password: '' });
        setNotice(`Welcome to SLHUB, ${data.user.name || 'writer'}!`);
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem('slhub_token');
    localStorage.removeItem('slhub_user');
    setUser(null);
    setPending([]);
    setNotice('You have been logged out.');
  }

  async function publish(event) {
    event.preventDefault();

    if (!user) {
      setShowWrite(false);
      openLogin();
      return;
    }

    setBusy(true);
    try {
      const data = await apiRequest('/articles', {
        method: 'POST',
        body: JSON.stringify({
          title: draft.title.trim(),
          category: draft.category,
          excerpt: draft.excerpt.trim(),
          content: draft.content.trim()
        })
      });

      setDraft({
        title: '',
        category: 'Technology',
        excerpt: '',
        content: ''
      });
      setShowWrite(false);
      setNotice(data.message || 'Your story was submitted for review.');
      await loadPosts();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function reviewArticle(id, status) {
    try {
      await apiRequest(`/admin/articles/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setNotice(
        status === 'published'
          ? 'Story approved and published.'
          : 'Story rejected.'
      );
      await loadPending();
      await loadPosts();
    } catch (error) {
      setNotice(error.message);
    }
  }

  function chooseCategory(item) {
    setCategory(item);
    setMenuOpen(false);
    document.getElementById('discover')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  return (
    <div className={dark ? 'app dark' : 'app light'}>
      <header className="nav">
        <a
          className="brand"
          href="#top"
          onClick={() => {
            setActive(null);
            setCategory('All');
          }}
        >
          <span className="brand-mark">SL</span>
          SL-HUB<span className="brand-dot">.</span>
        </a>

        <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
          <a href="#discover" onClick={() => setMenuOpen(false)}>Discover</a>
          <a href="#categories" onClick={() => setMenuOpen(false)}>Categories</a>
          <a href="#writers" onClick={() => setMenuOpen(false)}>Writers</a>
        </nav>

        <div className="nav-actions">
          <label className="search">
            <Search size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search stories..."
              aria-label="Search stories"
            />
          </label>

          <button
            className="icon-btn"
            onClick={() => setDark((value) => !value)}
            aria-label="Toggle theme"
            type="button"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <>
              <span className="user-label">{user.name}</span>
              <button
                className="icon-btn"
                onClick={logout}
                title="Log out"
                aria-label="Log out"
                type="button"
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <button className="write-btn" onClick={openLogin} type="button">
              <LogIn size={16} /> Sign in
            </button>
          )}

          <button className="write-btn" onClick={openWrite} type="button">
            <PenLine size={16} /> Write
          </button>

          <button
            className="icon-btn mobile-menu"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label="Toggle menu"
            type="button"
          >
            <Menu />
          </button>
        </div>
      </header>

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button
            onClick={() => setNotice('')}
            aria-label="Dismiss notification"
            type="button"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {active ? (
        <main className="article-view">
          <button className="back" onClick={() => setActive(null)} type="button">
            ← Back to stories
          </button>

          <div className="article-hero">
            <span className="eyebrow">{active.cat}</span>
            <h1>{active.title}</h1>
            <p>{active.desc}</p>

            <div className="byline">
              <span className="avatar">
                {(active.author || 'S').charAt(0).toUpperCase()}
              </span>
              <div>
                <b>{active.author}</b>
                <small>{active.date}</small>
              </div>
            </div>
          </div>

          <div className={`article-art ${active.color}`}>
            <span>{active.emoji}</span>
            <div>{active.tag}</div>
          </div>

          <article className="article-copy">
            {active.desc && <p className="lead">{active.desc}</p>}
            {(active.content || '')
              .split(/\n+/)
              .filter((paragraph) => paragraph.trim())
              .map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}

            <div className="article-actions">
              <button
                onClick={() => toggleItem(liked, setLiked, active.id)}
                type="button"
              >
                <Heart
                  size={17}
                  fill={liked.includes(active.id) ? 'currentColor' : 'none'}
                />
                {liked.includes(active.id) ? 'Liked' : 'Like story'}
              </button>
              <button
                onClick={() => toggleItem(saved, setSaved, active.id)}
                type="button"
              >
                <Bookmark
                  size={17}
                  fill={saved.includes(active.id) ? 'currentColor' : 'none'}
                />
                {saved.includes(active.id) ? 'Saved' : 'Save story'}
              </button>
            </div>
          </article>
        </main>
      ) : (
        <>
          <main id="top">
            <section className="hero">
              <div className="hero-copy">
                <div className="pill">
                  <Sparkles size={14} />
                  A home for curious minds
                </div>

                <h1>
                  Ideas worth
                  <br />
                  <span>sharing.</span> Stories
                  <br />
                  worth reading.
                </h1>

                <p>
                  Discover fresh perspectives on technology, culture,
                  gaming, learning and everything in between.
                </p>

                <div className="hero-cta">
                  <a href="#discover" className="primary-btn">
                    Explore stories <ArrowUpRight size={17} />
                  </a>
                  <button className="text-btn" onClick={openWrite} type="button">
                    Start writing <ChevronRight size={16} />
                  </button>
                </div>

                <div className="hero-stats">
                  <div>
                    <b>{posts.length}</b>
                    <small>Published stories</small>
                  </div>
                  <div>
                    <b>7</b>
                    <small>Curious categories</small>
                  </div>
                  <div>
                    <b>∞</b>
                    <small>New perspectives</small>
                  </div>
                </div>
              </div>

              <div className="hero-visual">
                <div className="orbit orbit-one"></div>
                <div className="orbit orbit-two"></div>
                <div className="visual-glow"></div>

                <div className="floating-card card-top">
                  <span>✦</span>
                  <div>
                    <b>Think freely.</b>
                    <small>Explore new ideas</small>
                  </div>
                </div>

                <div className="visual-core">
                  <span>SL</span>
                  <small>STORIES<br />LIVE HERE</small>
                </div>

                <div className="floating-card card-bottom">
                  <Flame size={18} />
                  <div>
                    <b>Fresh perspectives</b>
                    <small>Every day, every topic</small>
                  </div>
                </div>
              </div>
            </section>

            <section className="category-strip" id="categories">
              <div className="section-kicker">FIND YOUR INTEREST</div>
              <div className="cat-list">
                {CATEGORIES.map((item) => (
                  <button
                    key={item}
                    className={category === item ? 'cat active' : 'cat'}
                    onClick={() => chooseCategory(item)}
                    type="button"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>

            <section className="stories-section" id="discover">
              <div className="section-heading">
                <div>
                  <div className="section-kicker">
                    <span className="live-dot"></span>
                    THE SLHUB EDIT
                  </div>
                  <h2>
                    {category === 'All'
                      ? 'Stories for the curious.'
                      : `${category} stories.`}
                  </h2>
                  <p>Published stories from the SLHUB community.</p>
                </div>
                <div className="sort-note">
                  <Layers size={16} /> Latest stories
                </div>
              </div>

              {loading ? (
                <div className="empty">Loading stories from SLHUB...</div>
              ) : filtered.length === 0 ? (
                <div className="empty">
                  <Sparkles size={25} />
                  <h3>No stories found</h3>
                  <p>Try another category or search term.</p>
                </div>
              ) : (
                <div className="story-grid">
                  {filtered.map((story, index) => (
                    <div
                      className={`story-card ${index === 0 ? 'featured' : ''}`}
                      key={story.id}
                    >
                      <button
                        className={`story-art ${story.color}`}
                        onClick={() => setActive(story)}
                        aria-label={`Read ${story.title}`}
                        type="button"
                      >
                        <span className="art-symbol">{story.emoji}</span>
                        <span className="art-tag">{story.tag}</span>
                        <ArrowUpRight className="art-arrow" size={20} />
                      </button>

                      <div className="story-content">
                        <span className="eyebrow">{story.cat}</span>
                        <button
                          className="story-title"
                          onClick={() => setActive(story)}
                          type="button"
                        >
                          {story.title}
                        </button>
                        <p>{story.desc}</p>

                        <div className="story-meta">
                          <span className="mini-avatar">
                            {(story.author || 'S').charAt(0).toUpperCase()}
                          </span>
                          <b>{story.author}</b>
                          <span>·</span>
                          <span>{story.date}</span>

                          <div className="meta-actions">
                            <button
                              onClick={() => toggleItem(liked, setLiked, story.id)}
                              aria-label="Like story"
                              type="button"
                            >
                              <Heart
                                size={16}
                                fill={liked.includes(story.id) ? 'currentColor' : 'none'}
                              />
                            </button>
                            <button
                              onClick={() => toggleItem(saved, setSaved, story.id)}
                              aria-label="Save story"
                              type="button"
                            >
                              <Bookmark
                                size={16}
                                fill={saved.includes(story.id) ? 'currentColor' : 'none'}
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {user?.role === 'admin' && (
              <section className="admin-section">
                <button
                  className="admin-toggle"
                  onClick={() => setShowAdmin((value) => !value)}
                  type="button"
                >
                  <Shield size={18} />
                  Admin review
                  <span>{pending.length} pending</span>
                  <ChevronRight size={17} />
                </button>

                {showAdmin && (
                  <div className="pending-list">
                    {pending.length === 0 ? (
                      <p>No stories are waiting for
