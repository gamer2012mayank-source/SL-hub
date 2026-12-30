import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Menu, ArrowUpRight, Heart, Bookmark, PenLine,
  ChevronRight, Sun, Moon, Sparkles, Flame, Layers, X,
  LogIn, LogOut
} from 'lucide-react';

const cats = ['All', 'Technology', 'Gaming', 'Anime', 'Education', 'Entertainment', 'Lifestyle'];
const API = import.meta.env.VITE_API_URL || '';

const request = async (path, options = {}) => {
  const token = localStorage.getItem('slhub_token');
  const res = await fetch(`${API}/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
};

const formatArticle = (a) => ({
  id: a._id,
  cat: (a.category || 'Other').toUpperCase(),
  title: a.title,
  desc: a.excerpt || '',
  content: a.content || '',
  author: a.author?.name || 'SLHUB Writer',
  time: '5 min read',
  date: new Date(a.createdAt).toLocaleDateString(),
  color: 'blue',
  tag: (a.tags || [])[0] || 'Community story',
  emoji: '✦'
});

function App() {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [dark, setDark] = useState(true);
  const [saved, setSaved] = useState([]);
  const [liked, setLiked] = useState([]);
  const [active, setActive] = useState(null);
  const [menu, setMenu] = useState(false);
  const [showWrite, setShowWrite] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('slhub_user'));
    } catch {
      return null;
    }
  });
  const [posts, setPosts] = useState([]);
  const [draft, setDraft] = useState({
    title: '',
    category: 'Technology',
    excerpt: '',
    content: ''
  });
  const [auth, setAuth] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const loadPosts = async () => {
    try {
      const data = await request('/articles');
      setPosts(Array.isArray(data) ? data.map(formatArticle) : []);
      setNotice('');
    } catch (e) {
      setNotice('Could not reach the SLHUB API. Please check the backend and database connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const filtered = useMemo(() => {
    return posts.filter((s) =>
      (category === 'All' || s.cat.toLowerCase() === category.toLowerCase()) &&
      `${s.title} ${s.desc} ${s.cat}`.toLowerCase().includes(query.toLowerCase())
    );
  }, [category, query, posts]);

  const toggle = (arr, set, id) => {
    set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  async function submitAuth(e) {
    e.preventDefault();
    setBusy(true);

    try {
      const path = authMode === 'login' ? '/auth/login' : '/auth/register';
      const data = await request(path, {
        method: 'POST',
        body: JSON.stringify(auth)
      });

      if (authMode === 'register') {
        setNotice('Account created. Please log in.');
        setAuthMode('login');
      } else {
        localStorage.setItem('slhub_token', data.token);
        localStorage.setItem('slhub_user', JSON.stringify(data.user));
        setUser(data.user);
        setShowAuth(false);
        setNotice(`Welcome, ${data.user.name}!`);
      }
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem('slhub_token');
    localStorage.removeItem('slhub_user');
    setUser(null);
    setNotice('You have been logged out.');
  }

  async function publish(e) {
    e.preventDefault();

    if (!user) {
      setShowWrite(false);
      setShowAuth(true);
      return;
    }

    setBusy(true);

    try {
      await request('/articles', {
        method: 'POST',
        body: JSON.stringify({
          title: draft.title,
          category: draft.category,
          excerpt: draft.excerpt,
          content: draft.content
        })
      });

      setDraft({
        title: '',
        category: 'Technology',
        excerpt: '',
        content: ''
      });

      setShowWrite(false);
      setNotice(
        user.role === 'admin'
          ? 'Your story is published.'
          : 'Your story was submitted for admin review.'
      );

      await loadPosts();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={dark ? 'app dark' : 'app light'}>
      <header className="nav">
        <a
          className="brand"
          href="#"
          onClick={() => {
            setActive(null);
            setCategory('All');
          }}
        >
          <span className="brand-mark">SL</span>
          SL-HUB<span className="brand-dot">.</span>
        </a>

        <nav className={menu ? 'nav-links open' : 'nav-links'}>
          <a href="#discover" onClick={() => setActive(null)}>Discover</a>
          <a href="#categories">Categories</a>
          <a href="#writers">Writers</a>
        </nav>

        <div className="nav-actions">
          <label className="search">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stories..."
            />
          </label>

          <button
            className="icon-btn"
            aria-label="Toggle theme"
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <>
              <span className="user-label">{user.name}</span>
              <button className="icon-btn" title="Log out" onClick={logout}>
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <button
              className="write-btn"
              onClick={() => {
                setAuthMode('login');
                setShowAuth(true);
              }}
            >
              <LogIn size={16} /> Sign in
            </button>
          )}

          <button
            className="write-btn"
            onClick={() => user ? setShowWrite(true) : setShowAuth(true)}
          >
            <PenLine size={16} /> Write
          </button>

          <button
            className="icon-btn mobile-menu"
            onClick={() => setMenu(!menu)}
            aria-label="Open menu"
          >
            <Menu />
          </button>
        </div>
      </header>

      {notice && (
        <div className="notice" role="status">
          {notice}
          <button onClick={() => setNotice('')} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {active ? (
        <main className="article-view">
          <button className="back" onClick={() => setActive(null)}>
            ← Back to stories
          </button>

          <div className="article-hero">
            <span className="eyebrow">{active.cat}</span>
            <h1>{active.title}</h1>
            <p>{active.desc}</p>

            <div className="byline">
              <span className="avatar">{active.author[0]}</span>
              <div>
                <b>{active.author}</b>
                <small>{active.date} · {active.time}</small>
              </div>
            </div>
          </div>

          <div className={`article-art ${active.color}`}>
            <span>{active.emoji}</span>
            <div>{active.tag}</div>
          </div>

          <article className="article-copy">
            <p className="lead">{active.desc}</p>

            {(active.content || '').split('\n').filter(Boolean).map((p, i) => (
              <p key={i}>{p}</p>
            ))}

            <div className="article-actions">
              <button onClick={() => toggle(liked, setLiked, active.id)}>
                <Heart
                  size={17}
                  fill={liked.includes(active.id) ? 'currentColor' : 'none'}
                />
                {liked.includes(active.id) ? 'Liked' : 'Like story'}
              </button>

              <button onClick={() => toggle(saved, setSaved, active.id)}>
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
          <main>
            <section className="hero">
              <div className="hero-copy">
                <div className="pill">
                  <Sparkles size={14} /> A home for curious minds
                </div>

                <h1>
                  Ideas worth<br />
                  <span>sharing.</span> Stories<br />
                  worth reading.
                </h1>

                <p>
                  Discover fresh perspectives on technology, culture, gaming,
                  learning and everything in between.
                </p>

                <div className="hero-cta">
                  <a href="#discover" className="primary-btn">
                    Explore stories <ArrowUpRight size={17} />
                  </a>

                  <button
                    className="text-btn"
                    onClick={() => user ? setShowWrite(true) : setShowAuth(true)}
                  >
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

                <span className="spark spark-a">✧</span>
                <span className="spark spark-b">✦</span>
              </div>
            </section>

            <section className="category-strip" id="categories">
              <div className="section-kicker">FIND YOUR INTEREST</div>

              <div className="cat-list">
                {cats.map((c) => (
                  <button
                    key={c}
                    className={category === c ? 'cat active' : 'cat'}
                    onClick={() => {
                      setCategory(c);
                      document.getElementById('discover')?.scrollIntoView({
                        behavior: 'smooth'
                      });
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </section>

            <section className="stories-section" id="discover">
              <div className="section-heading">
                <div>
                  <div className="section-kicker">
                    <span className="live-dot"></span> THE SLHUB EDIT
                  </div>

                  <h2>
                    {category === 'All' ? 'Stories for the curious.' : `${category} stories.`}
                  </h2>

                  <p>Published stories from the SLHUB community.</p>
                </div>

                <div className="sort-note">
                  <Layers size={16} /> Latest stories
                </div>
              </div>

              {loading ? (
                <div className="empty">Loading stories from SLHUB...</div>
              ) : (
                <div className="story-grid">
                  {filtered.map((s, i) => (
                    <div className={`story-card ${i === 0 ? 'featured' : ''}`} key={s.id}>
                      <button
                        className={`story-art ${s.color}`}
                        onClick={() => setActive(s)}
                      >
                        <span className="art-symbol">{s.emoji}</span>
                        <span className="art-tag">{s.tag}</span>
                        <ArrowUpRight className="art-arrow" size={20} />
                      </button>

                      <div className="story-content">
                        <span className="eyebrow">{s.cat}</span>

                        <button
                          className="story-title"
                          onClick={() => setActive(s)}
                        >
                          {s.title}
                        </button>

                        <p>{s.desc}</p>

                        <div className="story-meta">
                          <span className="mini-avatar">{s.author[0]}</span>
                          <b>{s.author}</b>
                          <span>·</span>
                          <span>{s.time}</span>

                          <div className="meta-actions">
                            <button
                              aria-label="Like"
                              onClick={() => toggle(liked, setLiked, s.id)}
                            >
                              <Heart
                                size={16}
                                fill={liked.includes(s.id) ? 'currentColor' : 'none'}
                              />
                            </button>

                            <button
                              aria-label="Bookmark"
                              onClick={() => toggle(saved, setSaved, s.id)}
                            >
                              <Bookmark
                                size={16}
                                fill={saved.includes(s.id) ? 'currentColor' : 'none'}
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!loading && filtered.length === 0 && (
                <div className="empty">
                  {notice || 'No published stories yet. Sign in and write the first one!'}
                </div>
              )}
            </section>

            <section className="writer-banner" id="writers">
              <div className="writer-icon">
                <PenLine size={24} />
              </div>

              <div>
                <span className="section-kicker">YOUR VOICE BELONGS HERE</span>
                <h2>Have a story to tell?</h2>
                <p>Share what you know, what you love and what you've discovered.</p>
              </div>

              <button
                className="primary-btn"
                onClick={() => user ? setShowWrite(true) : setShowAuth(true)}
              >
                Become a writer <ArrowUpRight size={17} />
              </button>
            </section>
          </main>

          <footer>
            <a className="brand" href="#">
              <span className="brand-mark">SL</span>
              SL-HUB<span className="brand-dot">.</span>
            </a>
            <span>Your world.<br />Your stories.</span>
            <span>© 2026 SLHUB</span>
          </footer>
        </>
      )}

      {showAuth && (
        <div className="modal-backdrop" onClick={() => setShowAuth(false)}>
          <form
            className="write-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitAuth}
          >
            <button
              type="button"
              className="close"
              onClick={() => setShowAuth(false)}
            >
              <X />
            </button>

            <span className="section-kicker">SLHUB ACCOUNT</span>
            <h2>{authMode === 'login' ? 'Welcome back.' : 'Create account.'}</h2>

            <p className="modal-note">
              {authMode === 'login'
                ? 'Sign in to publish stories and join the community.'
                : 'Create an account to submit stories for review.'}
            </p>

            {authMode === 'register' && (
              <label>
                Your name
                <input
                  required
                  value={auth.name}
                  onChange={(e) => setAuth({ ...auth, name: e.target.value })}
                />
              </label>
            )}

            <label>
              Email
              <input
                type="email"
                required
                value={auth.email}
                onChange={(e) => setAuth({ ...auth, email: e.target.value })}
              />
            </label>

            <label>
              Password
              <input
                type="password"
                minLength="8"
                required
                value={auth.password}
                onChange={(e) => setAuth({ ...auth, password: e.target.value })}
              />
            </label>

            <button className="primary-btn submit" disabled={busy}>
              {busy ? 'Please wait...' : authMode === 'login' ? 'Sign in' : 'Create account'}
            </button>

            <button
              type="button"
              className="text-btn auth-switch"
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
            >
              {authMode === 'login'
                ? "Don't have an account? Register"
                : 'Already registered? Sign in'}
            </button>
          </form>
        </div>
      )}

      {showWrite && (
        <div className="modal-backdrop" onClick={() => setShowWrite(false)}>
          <form
            className="write-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={publish}
          >
            <button
              type="button"
              className="close"
              onClick={() => setShowWrite(false)}
            >
              <X />
            </button>

            <span className="section-kicker">COMMUNITY EDITOR</span>
            <h2>Start a story.</h2>

            <p className="modal-note">
              Your story will be sent to the admin for review before publication.
            </p>

            <label>
              Story title
              <input
                required
                maxLength="120"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>

            <label>
              Category
              <select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.valsaved, setSaved, active.id)
                }
              >
                <Bookmark
                  size={17}
                  fill={
                    saved.includes(active.id)
                      ? 'currentColor'
                      : 'none'
                  }
                />
                {saved.includes(active.id) ? 'Saved' : 'Save story'}
              </button>
            </div>
          </article>
        </main>
      ) : (
        <>
          <main>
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
                    Explore stories
                    <ArrowUpRight size={17} />
                  </a>

                  <button
                    className="text-btn"
                    onClick={() => {
                      if (user) {
                        setShowWrite(true);
                      } else {
                        setAuthMode('login');
                        setShowAuth(true);
                      }
                    }}
                  >
                    Start writing
                    <ChevronRight size={16} />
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
                  <small>
                    STORIES
                    <br />
                    LIVE HERE
                  </small>
                </div>

                <div className="floating-card card-bottom">
                  <Flame size={18} />
                  <div>
                    <b>Fresh perspectives</b>
                    <small>Every day, every topic</small>
                  </div>
                </div>

                <span className="spark spark-a">✦</span>
                <span className="spark spark-b">✧</span>
              </div>
            </section>

            <section className="category-strip" id="categories">
              <div className="section-kicker">
                FIND YOUR INTEREST
              </div>

              <div className="cat-list">
                {cats.map(item => (
                  <button
                    key={item}
                    className={
                      category === item ? 'cat active' : 'cat'
                    }
                    onClick={() => {
                      setCategory(item);
                      document
                        .getElementById('discover')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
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

                  <p>
                    Published stories from the SLHUB community.
                  </p>
                </div>

                <div className="sort-note">
                  <Layers size={16} />
                  Latest stories
                </div>
              </div>

              {loading ? (
                <div className="empty">
                  Loading stories from SLHUB...
                </div>
              ) : (
                <div className="story-grid">
                  {filtered.map((story, index) => (
                    <div
                      className={
                        `story-card ${index === 0 ? 'featured' : ''}`
                      }
                      key={story.id}
                    >
                      <button
                        className={`story-art ${story.color}`}
                        onClick={() => setActive(story)}
                        aria-label={`Read ${story.title}`}
                      >
                        <span className="art-symbol">
                          {story.emoji}
                        </span>

                        <span className="art-tag">
                          {story.tag}
                        </span>

                        <ArrowUpRight
                          className="art-arrow"
                          size={20}
                        />
                      </button>

                      <div className="story-content">
                        <span className="eyebrow">
                          {story.cat}
                        </span>

                        <button
                          className="story-title"
                          onClick={() => setActive(story)}
                        >
                          {story.title}
                        </button>

                        <p>{story.desc}</p>

                        <div className="story-meta">
                          <span className="mini-avatar">
                            {story.author.charAt(0).toUpperCase()}
                          </span>

                          <b>{story.author}</b>
                          <span>·</span>
                          <span>{story.time}</span>

                          <div className="meta-actions">
                            <button
                              aria-label="Like story"
                              onClick={() =>
                                toggle(liked, setLiked, story.id)
                              }
                            >
                              <Heart
                                size={16}
                                fill={
                                  liked.includes(story.id)
                                    ? 'currentColor'
                                    : 'none'
                                }
                              />
                            </button>

                            <button
                              aria-label="Bookmark story"
                              onClick={() =>
                                toggle(saved, setSaved, story.id)
                              }
                            >
                              <Bookmark
                                size={16}
                                fill={
                                  saved.includes(story.id)
                                    ? 'currentColor'
                                    : 'none'
                                }
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!loading && filtered.length === 0 && (
                <div className="empty">
                  {notice ||
                    'No published stories yet. Sign in and write the first one!'}
                </div>
              )}
            </section>

            <section className="writer-banner" id="writers">
              <div className="writer-icon">
                <PenLine size={24} />
              </div>

              <div>
                <span className="section-kicker">
                  YOUR VOICE BELONGS HERE
                </span>

                <h2>Have a story to tell?</h2>

                <p>
                  Share what you know, what you love and what
                  you've discovered.
                </p>
              </div>

              <button
                className="primary-btn"
                onClick={() => {
                  if (user) {
                    setShowWrite(true);
                  } else {
                    setAuthMode('login');
                    setShowAuth(true);
                  }
                }}
              >
                Become a writer
                <ArrowUpRight size={17} />
              </button>
            </section>
          </main>

          <footer>
            <a className="brand" href="#">
              <span className="brand-mark">S</span>
              LHUB<span className="brand-dot">.</span>
            </a>

            <span>
              Your world
