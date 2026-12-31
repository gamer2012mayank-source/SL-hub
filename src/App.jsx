import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Menu, ArrowUpRight, Heart, Bookmark, PenLine,
  ChevronRight, Sun, Moon, Sparkles, Flame, Layers, X,
  LogIn, LogOut, Check, Shield, Send
} from 'lucide-react';
import './style.css';

const cats = [
  'All', 'Technology', 'Gaming', 'Anime',
  'Education', 'Entertainment', 'Lifestyle'
];

const API = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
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
    throw new Error(data.error || 'Something went wrong.');
  }

  return data;
}

function formatArticle(article) {
  return {
    id: article._id,
    cat: article.category || 'Other',
    title: article.title || 'Untitled story',
    desc: article.excerpt || '',
    content: article.content || '',
    author: article.author?.name || 'SLHUB Writer',
    date: article.createdAt
      ? new Date(article.createdAt).toLocaleDateString()
      : '',
    tag: article.tags?.[0] || 'Community story',
    emoji: '✦',
    color: 'blue'
  };
}

export default function App() {
  const [dark, setDark] = useState(true);
  const [menu, setMenu] = useState(false);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState([]);
  const [active, setActive] = useState(null);

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('slhub_user')) || null;
    } catch {
      return null;
    }
  });

  const [saved, setSaved] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('slhub_saved')) || [];
    } catch {
      return [];
    }
  });

  const [liked, setLiked] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('slhub_liked')) || [];
    } catch {
      return [];
    }
  });

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const [showAuth, setShowAuth] = useState(false);
  const [showWrite, setShowWrite] = useState(false);
  const [authMode, setAuthMode] = useState('login');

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

  const [pending, setPending] = useState([]);
  const [showAdmin, setShowAdmin] = useState(false);

  async function loadPosts() {
    setLoading(true);

    try {
      const data = await request('/articles');
      setPosts(Array.isArray(data) ? data.map(formatArticle) : []);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadPending() {
    if (user?.role !== 'admin') return;

    try {
      const data = await request('/admin/pending');
      setPending(Array.isArray(data) ? data : []);
    } catch (error) {
      setNotice(error.message);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') loadPending();
  }, [user]);

  useEffect(() => {
    localStorage.setItem('slhub_saved', JSON.stringify(saved));
  }, [saved]);

  useEffect(() => {
    localStorage.setItem('slhub_liked', JSON.stringify(liked));
  }, [liked]);

  const filtered = useMemo(() => {
    return posts.filter((post) => {
      const categoryMatch =
        category === 'All' ||
        post.cat.toLowerCase() === category.toLowerCase();

      const searchMatch =
        `${post.title} ${post.desc} ${post.cat} ${post.author}`
          .toLowerCase()
          .includes(query.toLowerCase());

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

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);

    try {
      const path =
        authMode === 'login'
          ? '/auth/login'
          : '/auth/register';

      const data = await request(path, {
        method: 'POST',
        body: JSON.stringify(auth)
      });

      if (authMode === 'register') {
        setNotice('Account created. Please sign in.');
        setAuthMode('login');
        setAuth((current) => ({
          ...current,
          password: ''
        }));
      } else {
        localStorage.setItem('slhub_token', data.token);
        localStorage.setItem('slhub_user', JSON.stringify(data.user));

        setUser(data.user);
        setShowAuth(false);
        setAuth({ name: '', email: '', password: '' });
        setNotice(`Welcome to SLHUB, ${data.user.name}!`);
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
      setShowAuth(true);
      return;
    }

    setBusy(true);

    try {
      const data = await request('/articles', {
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
      setNotice(data.message || 'Your story was submitted.');

      await loadPosts();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function reviewArticle(id, status) {
    try {
      await request(`/admin/articles/${id}/status`, {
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

  function openWrite() {
    if (!user) {
      setAuthMode('login');
      setShowAuth(true);
    } else {
      setShowWrite(true);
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
          <a href="#discover" onClick={() => setMenu(false)}>Discover</a>
          <a href="#categories" onClick={() => setMenu(false)}>Categories</a>
          <a href="#writers" onClick={() => setMenu(false)}>Writers</a>
        </nav>

        <div className="nav-actions">
          <label className="search">
            <Search size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search stories..."
            />
          </label>

          <button
            className="icon-btn"
            onClick={() => setDark(!dark)}
            aria-label="Toggle theme"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <>
              <span className="user-label">{user.name}</span>
              <button className="icon-btn" onClick={logout} title="Log out">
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

          <button className="write-btn" onClick={openWrite}>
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
              <span className="avatar">
                {active.author.charAt(0).toUpperCase()}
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
            <p className="lead">{active.desc}</p>

            {(active.content || '')
              .split('\n')
              .filter(Boolean)
              .map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}

            <div className="article-actions">
              <button onClick={() => toggleItem(liked, setLiked, active.id)}>
                <Heart
                  size={17}
                  fill={liked.includes(active.id) ? 'currentColor' : 'none'}
                />
                {liked.includes(active.id) ? 'Liked' : 'Like story'}
              </button>

              <button onClick={() => toggleItem(saved, setSaved, active.id)}>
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
                  Explore stories <ArrowUpRight size={17} />
                </a>

                <button className="text-btn" onClick={openWrite}>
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
              {cats.map((item) => (
                <button
                  key={item}
                  className={category === item ? 'cat active' : 'cat'}
                  onClick={() => setCategory(item)}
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
                        <span>{story.date}</span>

                        <div className="meta-actions">
                          <button
                            onClick={() =>
                              toggleItem(liked, setLiked, story.id)
                            }
                            aria-label="Like story"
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
                            onClick={() =>
                              toggleItem(saved, setSaved, story.id)
                            }
                            aria-label="Save story"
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
          </section>

          {user?.role === 'admin' && (
            <section className="admin-section">
              <button
                className="admin-toggle"
                onClick={() => setShowAdmin(!showAdmin)}
              >
                <Shield size={18} />
                Admin review
                <span>{pending.length} pending</span>
                <ChevronRight size={17} />
              </button>

              {showAdmin && (
                <div className="pending-list">
                  {pending.length === 0 ? (
                    <p>No stories are waiting for review.</p>
                  ) : (
                    pending.map((article) => (
                      <div className="pending-card" key={article._id}>
                        <div>
                          <b>{article.title}</b>
                          <p>
                            By {article.author?.name || 'Unknown writer'}
                          </p>
                          <small>{article.category}</small>
                        </div>

                        <div className="review-actions">
                          <button
                            className="approve-btn"
                            onClick={() =>
                              reviewArticle(article._id, 'published')
                            }
                          >
                            <Check size={16} /> Approve
                          </button>

                          <button
                            className="reject-btn"
                            onClick={() =>
                              reviewArticle(article._id, 'rejected')
                            }
                          >
                            <X size={16} /> Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          )}

          <section className="writer-banner" id="writers">
            <div className="writer-icon">
              <PenLine size={25} />
            </div>
            <div>
              <span className="section-kicker">YOUR VOICE MATTERS</span>
              <h2>Have a story to osts.length}</b>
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
