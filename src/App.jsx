import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Menu, ArrowUpRight, Heart, Bookmark, PenLine,
  ChevronLeft, Sun, Moon, Sparkles, Flame, Layers, X,
  LogIn, LogOut, Check, Shield, BookOpen, Clock3, Trash2,
  Home, Compass, PlusSquare, UserRound, BookmarkCheck, User, Send,
  MessageCircle, Bell
} from 'lucide-react';
import './style.css';
import Profile from './Profile';

const CATEGORIES = [
  'All', 'Technology', 'Gaming', 'Anime',
  'Education', 'Entertainment', 'Lifestyle'
];

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const STORAGE = {
  token: 'slhub_token',
  user: 'slhub_user',
  saved: 'slhub_saved',
  liked: 'slhub_liked',
  theme: 'slhub_theme'
};

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

async function request(path, options = {}) {
  const token = localStorage.getItem(STORAGE.token);
  const headers = { ...(options.headers || {}) };
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      ...options,
      headers
    });
  } catch {
    throw new Error('Cannot connect to SLHUB. Please check your connection and try again.');
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {};

  if (!response.ok) {
    throw new Error(data.error || data.message || `Request failed (${response.status})`);
  }
  return data;
}

function articleFromAPI(item) {
  const authorObject =
    item.author && typeof item.author === 'object'
      ? item.author
      : null;

  return {
    id: String(item._id || item.id || item.slug || ''),

    authorId: String(
      authorObject?._id ||
      item.author ||
      item.authorId ||
      ''
    ),

    title: item.title || 'Untitled story',
    excerpt: item.excerpt || '',
    content: item.content || '',
    category: item.category || 'Other',

    author:
      authorObject?.name ||
      item.authorName ||
      'SLHUB Writer',
    authorUsername: authorObject?.username || item.authorUsername || '',
authorAvatar: authorObject?.avatar || item.authorAvatar || '',

    date: item.createdAt
      ? new Date(item.createdAt).toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        })
      : 'Recently published',

    tags: Array.isArray(item.tags) ? item.tags : [],
    coverImage: item.coverImage || '',
    color: categoryColor(item.category)
  };
}
function categoryColor(category = '') {
  const colors = {
    technology: 'blue',
    gaming: 'purple',
    anime: 'pink',
    education: 'cyan',
    entertainment: 'orange',
    lifestyle: 'green'
  };
  return colors[String(category).toLowerCase()] || 'blue';
}

function initials(name = 'SL') {
  return String(name).trim().split(/\s+/).slice(0, 2)
    .map(part => part[0] || '').join('').toUpperCase() || 'SL';
}

export default function App() {
  const [dark, setDark] = useState(() => readJSON(STORAGE.theme, true));
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [articles, setArticles] = useState([]);
  const [activeArticle, setActiveArticle] = useState(null);
  const [user, setUser] = useState(() =>
    localStorage.getItem(STORAGE.token) ? readJSON(STORAGE.user, null) : null
  );
  const [saved, setSaved] = useState(() => readJSON(STORAGE.saved, []));
  const [liked, setLiked] = useState(() => readJSON(STORAGE.liked, []));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [authError, setAuthError] = useState('');
  const [authOpen, setAuthOpen] = useState(() =>
    !localStorage.getItem(STORAGE.token) || !readJSON(STORAGE.user, null)
  );
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [writeOpen, setWriteOpen] = useState(false);
  const [draft, setDraft] = useState({
    title: '', excerpt: '', content: '', category: 'Technology', tags: ''
  });
  const [adminOpen, setAdminOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(
  () => localStorage.getItem('slhub_profile_open') === 'true'
);

const [profileUsername, setProfileUsername] = useState(
  () => localStorage.getItem('slhub_profile_username') || null
);

const [activeView, setActiveView] = useState(
  () => localStorage.getItem('slhub_active_view') || 'home'
);

useEffect(() => {
  localStorage.setItem('slhub_profile_open', String(profileOpen));

  if (profileUsername) {
    localStorage.setItem('slhub_profile_username', profileUsername);
  } else {
    localStorage.removeItem('slhub_profile_username');
  }
}, [profileOpen, profileUsername]);


  // MESSAGES SYSTEM
const [selectedChat, setSelectedChat] = useState(null);
const [mobileChatOpen, setMobileChatOpen] = useState(false);
  useEffect(() => {
  localStorage.setItem('slhub_active_view', activeView);
}, [activeView]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  useEffect(() => {
  const handleScroll = () => {
    const collapsed = window.scrollY > 40;

    setIsSidebarCollapsed(collapsed);
    document.body.classList.toggle('sidebar-collapsed', collapsed);
  };

  handleScroll();
  window.addEventListener('scroll', handleScroll, { passive: true });

  return () => {
    window.removeEventListener('scroll', handleScroll);
    document.body.classList.remove('sidebar-collapsed');
  };
}, []);

  // TEMPORARY CHAT PREVIEW DATA
const demoChats = [
  {
    id: 'chat-1',
    name: 'Alex Morgan',
    username: '@alexm',
    avatar: '',
    lastMessage: 'Hey! How are you?',
    time: '10:42 AM',
    unread: 2,
    online: true
  },
  {
    id: 'chat-2',
    name: 'Creative Studio',
    username: '@creativestudio',
    avatar: '',
    lastMessage: 'That design looks amazing!',
    time: 'Yesterday',
    unread: 0,
    online: false
  },
  {
    id: 'chat-3',
    name: 'Jordan Lee',
    username: '@jordanlee',
    avatar: '',
    lastMessage: 'Thanks for sharing!',
    time: 'Yesterday',
    unread: 1,
    online: false
  }
];
  const [pending, setPending] = useState([]);
 const [comments, setComments] = useState([]);
const [commentText, setCommentText] = useState('');
const [commentsLoading, setCommentsLoading] = useState(false);
const [commentBusy, setCommentBusy] = useState(false); 

  useEffect(() => {
  if (!authOpen || authMode !== 'login') return;

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  if (!clientId) {
    setAuthError('Google Client ID is missing. Check Render environment variables.');
    return;
  }

  let attempts = 0;

  const timer = setInterval(() => {
    const googleIdentity = window.google?.accounts?.id;
    const container = document.getElementById('google-signin-button');

    attempts++;

    if (!googleIdentity || !container) {
      if (attempts >= 50) {
        clearInterval(timer);
        setAuthError(
          !googleIdentity
            ? 'Google script did not load. Check index.html.'
            : 'Google button container was not found.'
        );
      }
      return;
    }

    clearInterval(timer);

    try {
      googleIdentity.initialize({
  client_id: clientId,
  ux_mode: 'popup',
  callback: (response) => {
    console.log('GSI RESPONSE:', response);

    if (response?.credential) {
      console.log('Google credential received.');
      handleGoogleLogin(response.credential);
    } else {
      console.error('GSI returned no credential:', response);
      setAuthError('Google did not return a credential. Please try again.');
    }
  }
});

      container.innerHTML = '';

      googleIdentity.renderButton(container, {
        theme: dark ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'rectangular',
        text: 'continue_with',
        width: 320
      });

    } catch (error) {
      console.error('Google button error:', error);
      setAuthError('Google button error: ' + error.message);
    }
  }, 200);

  return () => clearInterval(timer);
}, [authOpen, authMode, dark]);
  const isAdmin = user?.role === 'admin';

  async function loadArticles(showLoader = true) {
    if (showLoader) setLoading(true);
    try {
      const data = await request('/articles');
      const list = Array.isArray(data) ? data : (data.articles || []);
      setArticles(list.map(articleFromAPI));
    } catch (error) {
      setNotice(error.message);
      setArticles([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadPending() {
    if (!isAdmin) return;
    try {
      const data = await request('/admin/pending');
      setPending((Array.isArray(data) ? data : data.articles || []).map(item => ({
        ...item,
        id: String(item._id || item.id || ''),
        authorName: item.author?.name || 'SLHUB Writer'
      })));
    } catch (error) {
      setNotice(error.message);
    }
  }

  useEffect(() => {
    loadArticles();
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE.saved, JSON.stringify(saved));
  }, [saved]);

  useEffect(() => {
    localStorage.setItem(STORAGE.liked, JSON.stringify(liked));
  }, [liked]);

  useEffect(() => {
    localStorage.setItem(STORAGE.theme, JSON.stringify(dark));
  }, [dark]);

  useEffect(() => {
    if (isAdmin) loadPending();
    else setPending([]);
  }, [user]);

  const visibleArticles = useMemo(() => {
    const term = query.trim().toLowerCase();
    return articles.filter(article => {
      const matchesCategory = category === 'All' ||
        article.category.toLowerCase() === category.toLowerCase();
      const searchable = [
        article.title, article.excerpt, article.content,
        article.category, article.author, ...(article.tags || [])
      ].join(' ').toLowerCase();
      return matchesCategory && (!term || searchable.includes(term));
    });
  }, [articles, category, query]);

  const displayArticles = activeView === 'saved'
  ? visibleArticles.filter(article => saved.includes(article.id))
  : visibleArticles;

  function toggleInList(id, list, setter) {
    setter(current => current.includes(id)
      ? current.filter(value => value !== id)
      : [...current, id]);
  }

    async function deleteArticle(article) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${article.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await request(`/articles/${article.id}`, {
        method: 'DELETE'
      });

      setArticles(current =>
        current.filter(item => item.id !== article.id)
      );

      setActiveArticle(null);
      setNotice('Story deleted successfully.');
    } catch (error) {
      setNotice(error.message || 'Could not delete story.');
    }
    }
  
  function openAuth(mode = 'login') {
    setAuthMode(mode);
    setAuthOpen(true);
    setMenuOpen(false);
  }

  function startWriting() {
    if (!user) {
      openAuth('login');
      setNotice('Please sign in before submitting a story.');
      return;
    }
    setWriteOpen(true);
  }

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    setAuthError('');
    try {
      const payload = authMode === 'register'
        ? authForm
        : { email: authForm.email, password: authForm.password };
      const data = await request(
        authMode === 'register' ? '/auth/register' : '/auth/login',
        { method: 'POST', body: JSON.stringify(payload) }
      );

      if (authMode === 'register') {
        setNotice(data.message || 'Account created. Please sign in.');
        setAuthMode('login');
        setAuthForm(current => ({ ...current, password: '' }));
        return;
      }

      if (!data.token || !data.user) {
        throw new Error('The server returned an incomplete sign-in response.');
      }
      localStorage.setItem(STORAGE.token, data.token);
      localStorage.setItem(STORAGE.user, JSON.stringify(data.user));
      setUser(data.user);
      setAuthOpen(false);
      setAuthForm({ name: '', email: '', password: '' });
      setNotice(`Welcome, ${data.user.name || 'reader'}!`);
        } catch (error) {
  setAuthError(error.message);
} finally {
      setBusy(false);
    }
  }

  async function handleGoogleLogin(credential) {
  setBusy(true);
  setAuthError('');

  try {
    const data = await request('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential })
    });

    if (!data.token || !data.user) {
      throw new Error('Incomplete Google sign-in response.');
    }

    localStorage.setItem(STORAGE.token, data.token);
    localStorage.setItem(STORAGE.user, JSON.stringify(data.user));

    setUser(data.user);
    setAuthOpen(false);
    setAuthForm({ name: '', email: '', password: '' });
    setNotice(`Welcome, ${data.user.name || 'reader'}!`);
  } catch (error) {
    setAuthError(error.message || 'Google sign-in failed.');
  } finally {
    setBusy(false);
  }
  }
  
  function logout() {
    // Clear the saved session first so the app cannot restore the old user.
    localStorage.removeItem(STORAGE.token);
    localStorage.removeItem(STORAGE.user);

    // Clear any saved view state that should not survive sign-out.
    localStorage.removeItem('slhub_profile_open');
    localStorage.removeItem('slhub_profile_username');
    localStorage.removeItem('slhub_active_view');

    // Reloading makes the initial auth check render the premium login screen.
    window.location.replace('/');
  }

  async function submitStory(event) {
    event.preventDefault();
    if (!user) {
      setWriteOpen(false);
      openAuth('login');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const tags = draft.tags.split(',').map(tag => tag.trim()).filter(Boolean);
      const data = await request('/articles', {
        method: 'POST',
        body: JSON.stringify({
          title: draft.title.trim(),
          excerpt: draft.excerpt.trim(),
          content: draft.content.trim(),
          category: draft.category,
          tags
        })
      });
      setWriteOpen(false);
      setDraft({
        title: '', excerpt: '', content: '',
        category: 'Technology', tags: ''
      });
      setNotice(data.message || 'Your story has been submitted.');
      if (isAdmin) await loadArticles(false);
      await loadPending();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateArticleStatus(id, status) {
    if (!id) return;
    setBusy(true);
    try {
      await request(`/admin/articles/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setNotice(status === 'published' ? 'Story approved and published.' : 'Story rejected.');
      await Promise.all([loadPending(), loadArticles(false)]);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function loadComments(articleId) {
  if (!articleId) return;

  setCommentsLoading(true);

  try {
    const data = await request(`/articles/${articleId}/comments`);
    setComments(data.comments || []);
  } catch (error) {
    setNotice(error.message || 'Could not load comments.');
    setComments([]);
  } finally {
    setCommentsLoading(false);
  }
}

useEffect(() => {
  if (activeArticle?.id) {
    setComments([]);
    setCommentText('');
    loadComments(activeArticle.id);
  } else {
    setComments([]);
    setCommentText('');
  }
}, [activeArticle?.id]);

async function submitComment(event) {
  event.preventDefault();

  if (!user) {
    openAuth('login');
    return;
  }

  const text = commentText.trim();
  if (!text || !activeArticle) return;

  setCommentBusy(true);

  try {
    const data = await request(
      `/articles/${activeArticle.id}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({ text })
      }
    );

    setComments(current => [...current, data.comment]);
    setCommentText('');
  } catch (error) {
    setNotice(error.message || 'Could not post comment.');
  } finally {
    setCommentBusy(false);
  }
}

async function deleteComment(commentId) {
  try {
    await request(
      `/articles/${activeArticle.id}/comments/${commentId}`,
      { method: 'DELETE' }
    );

    setComments(current =>
      current.filter(comment => comment._id !== commentId)
    );
  } catch (error) {
    setNotice(error.message || 'Could not delete comment.');
  }
}
  function closeArticle() {
    setActiveArticle(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (!user) {
    return (
      <div className="slhub-login-screen">
        <style>{`
          .slhub-login-screen{min-height:100vh;width:100%;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;padding:32px 20px;box-sizing:border-box;background:#080910;color:#f8fafc;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
          .slhub-login-screen *{box-sizing:border-box}
          .slhub-login-screen:before,.slhub-login-screen:after{content:"";position:absolute;border-radius:50%;filter:blur(2px);pointer-events:none}
          .slhub-login-screen:before{width:520px;height:520px;left:-210px;top:-230px;background:radial-gradient(circle,rgba(124,58,237,.28),transparent 68%)}
          .slhub-login-screen:after{width:600px;height:600px;right:-260px;bottom:-330px;background:radial-gradient(circle,rgba(59,130,246,.2),transparent 68%)}
          .slhub-login-shell{position:relative;z-index:1;width:min(1050px,100%);min-height:620px;display:grid;grid-template-columns:1.08fr .92fr;border:1px solid rgba(255,255,255,.12);border-radius:28px;overflow:hidden;background:rgba(16,18,30,.82);box-shadow:0 30px 100px rgba(0,0,0,.5);backdrop-filter:blur(22px)}
          .slhub-login-showcase{padding:58px 54px;display:flex;flex-direction:column;justify-content:space-between;position:relative;background:linear-gradient(145deg,rgba(124,58,237,.2),rgba(15,23,42,.2) 55%,rgba(37,99,235,.16))}
          .slhub-login-brand{display:flex;align-items:center;gap:12px;font-size:21px;font-weight:850;letter-spacing:-.7px}
          .slhub-login-mark{width:42px;height:42px;display:grid;place-items:center;border-radius:14px;background:linear-gradient(135deg,#a855f7,#6366f1);box-shadow:0 8px 30px rgba(139,92,246,.38);font-size:15px}
          .slhub-login-brand span:last-child{color:#a78bfa}
          .slhub-login-promo{max-width:440px;margin:48px 0}
          .slhub-login-kicker{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid rgba(196,181,253,.25);border-radius:99px;background:rgba(139,92,246,.1);color:#c4b5fd;font-size:10px;font-weight:800;letter-spacing:1.7px}
          .slhub-login-promo h1{margin:22px 0 16px;font-size:clamp(38px,5vw,62px);line-height:1.02;letter-spacing:-2.8px;font-weight:850}
          .slhub-login-promo h1 span{background:linear-gradient(90deg,#c084fc,#818cf8,#60a5fa);background-clip:text;-webkit-background-clip:text;color:transparent}
          .slhub-login-promo p{max-width:390px;color:#a7aabd;font-size:15px;line-height:1.8;margin:0}
          .slhub-login-feature{display:flex;align-items:center;gap:13px;color:#c5c8d6;font-size:12px;line-height:1.6}
          .slhub-login-feature-icon{width:38px;height:38px;display:grid;place-items:center;border-radius:12px;background:rgba(167,139,250,.13);color:#c4b5fd;font-size:17px}
          .slhub-login-form-side{padding:58px 48px;display:flex;align-items:center;justify-content:center;background:rgba(8,10,18,.38)}
          .slhub-login-form-wrap{width:100%;max-width:370px}
          .slhub-login-form-wrap .slhub-form-eyebrow{color:#a78bfa;font-size:10px;font-weight:850;letter-spacing:2px}
          .slhub-login-form-wrap h2{font-size:31px;letter-spacing:-1.2px;margin:12px 0 8px;color:#fff}
          .slhub-login-subtitle{margin:0 0 28px;color:#969bad;font-size:13px;line-height:1.7}
          .slhub-login-form{display:grid;gap:16px}
          .slhub-login-form label{display:grid;gap:8px;color:#cbd0df;font-size:12px;font-weight:650}
          .slhub-login-form input{width:100%;height:48px;padding:0 14px;border:1px solid rgba(148,163,184,.2);border-radius:12px;outline:none;background:rgba(255,255,255,.045);color:#fff;font:inherit;font-size:13px;transition:border-color .2s,box-shadow .2s}
          .slhub-login-form input:focus{border-color:#a78bfa;box-shadow:0 0 0 3px rgba(167,139,250,.13)}
          .slhub-login-form input::placeholder{color:#6f7486}
          .slhub-login-submit{height:49px;margin-top:5px;border:0;border-radius:12px;display:flex;align-items:center;justify-content:center;gap:10px;background:linear-gradient(100deg,#9333ea,#6366f1);color:#fff;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 10px 28px rgba(99,102,241,.25);transition:transform .2s,filter .2s}
          .slhub-login-submit:hover{transform:translateY(-1px);filter:brightness(1.1)}
          .slhub-login-submit:disabled{opacity:.65;cursor:wait;transform:none}
          .slhub-login-error{padding:11px 13px;border:1px solid rgba(248,113,113,.3);border-radius:11px;background:rgba(239,68,68,.09);color:#fca5a5;font-size:12px;line-height:1.55;overflow-wrap:anywhere}
          .slhub-login-divider{display:flex;align-items:center;gap:12px;margin:22px 0;color:#73798c;font-size:9px;font-weight:800;letter-spacing:1.5px}
          .slhub-login-divider:before,.slhub-login-divider:after{content:"";height:1px;flex:1;background:rgba(148,163,184,.16)}
          .slhub-login-google{display:flex;justify-content:center;min-height:42px}
          .slhub-login-google>div{max-width:100%}
          .slhub-login-switch{width:100%;margin-top:23px;border:0;background:none;color:#aeb4c6;font-size:12px;cursor:pointer}
          .slhub-login-switch strong{color:#c4b5fd;font-weight:750}
          .slhub-login-footer{margin-top:30px;color:#62697b;font-size:10px;text-align:center}
          @media(max-width:760px){.slhub-login-screen{padding:14px;align-items:flex-start;min-height:100dvh}.slhub-login-shell{grid-template-columns:1fr;min-height:0;border-radius:22px}.slhub-login-showcase{padding:24px 24px 18px;min-height:220px}.slhub-login-promo{margin:28px 0 12px}.slhub-login-promo h1{font-size:39px;letter-spacing:-1.8px;margin:14px 0 9px}.slhub-login-promo p{font-size:12px;line-height:1.6}.slhub-login-feature{display:none}.slhub-login-form-side{padding:30px 24px 34px}.slhub-login-form-wrap h2{font-size:27px}.slhub-login-brand{font-size:18px}.slhub-login-mark{width:36px;height:36px}}
        `}</style>
        <div className="slhub-login-shell">
          <section className="slhub-login-showcase">
            <div className="slhub-login-brand">
              <span className="slhub-login-mark">SL</span>
              <span>SL-HUB<span>.</span></span>
            </div>
            <div className="slhub-login-promo">
              <span className="slhub-login-kicker"><Sparkles size={13} /> YOUR WORLD. YOUR VOICE.</span>
              <h1>Ideas deserve<br /><span>a place to grow.</span></h1>
              <p>Discover fresh perspectives, share what inspires you, and connect with a community built around creativity.</p>
            </div>
            <div className="slhub-login-feature">
              <span className="slhub-login-feature-icon"><BookOpen size={18} /></span>
              <span><strong>Read · Create · Connect</strong><br />A community for stories and curious minds.</span>
            </div>
          </section>
          <section className="slhub-login-form-side">
            <div className="slhub-login-form-wrap">
              <span className="slhub-form-eyebrow">WELCOME TO THE COMMUNITY</span>
              <h2>{authMode === 'login' ? 'Welcome back.' : 'Create your account.'}</h2>
              <p className="slhub-login-subtitle">{authMode === 'login' ? 'Sign in to continue to your SL-HUB space.' : 'Join SL-HUB and start sharing your ideas.'}</p>
              <form className="slhub-login-form" onSubmit={submitAuth}>
                {authError && <div className="slhub-login-error" role="alert">{authError}</div>}
                {authMode === 'register' && (
                  <label>Your name
                    <input required minLength="2" maxLength="60" autoComplete="name" value={authForm.name}
                      onChange={event => setAuthForm({ ...authForm, name: event.target.value })} placeholder="Enter your name" />
                  </label>
                )}
                <label>Email address
                  <input type="email" required autoComplete="email" value={authForm.email}
                    onChange={event => setAuthForm({ ...authForm, email: event.target.value })} placeholder="you@example.com" />
                </label>
                <label>Password
                  <input type="password" required minLength={authMode === 'register' ? 8 : 1}
                    autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} value={authForm.password}
                    onChange={event => setAuthForm({ ...authForm, password: event.target.value })}
                    placeholder={authMode === 'register' ? 'At least 8 characters' : 'Enter your password'} />
                </label>
                <button className="slhub-login-submit" type="submit" disabled={busy}>
                  {busy ? 'Please wait...' : authMode === 'login' ? 'Sign in to SL-HUB' : 'Create account'}
                  <ArrowUpRight size={17} />
                </button>
              </form>
              {authMode === 'login' && (
                <>
                  <div className="slhub-login-divider">OR CONTINUE WITH</div>
                  <div className="slhub-login-google"><div id="google-signin-button" /></div>
                </>
              )}
              <button className="slhub-login-switch" type="button" onClick={() => {
                setAuthError('');
                setAuthMode(mode => mode === 'login' ? 'register' : 'login');
              }}>
                {authMode === 'login' ? <>New to SL-HUB? <strong>Create an account</strong></> : <>Already a member? <strong>Sign in</strong></>}
              </button>
              <div className="slhub-login-footer">© {new Date().getFullYear()} SL-HUB · A space for ideas.</div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className={dark ? 'app dark' : 'app light'}>
      <header className="nav insta-topbar">
  <a
    className="brand"
    href="#top"
    onClick={() => {
      setActiveArticle(null);
      setMenuOpen(false);
    }}
  >
    <span className="brand-mark">SL</span>
    SL-HUB<span className="brand-dot">.</span>
  </a>

  <div className="nav-actions">
    <label className="search">
      <Search size={16} />
      <input
        aria-label="Search stories"
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="Search stories..."
      />
    </label>

    <button
      className="icon-btn"
      onClick={() => setDark(value => !value)}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>

    {user ? (
      <>
        <button
          type="button"
          className="nav-profile-avatar"
          onClick={() => {
  setActiveArticle(null);
  setProfileUsername(null);
  setProfileOpen(true);
  setMenuOpen(false);
}}
          title="My Profile"
          aria-label="My Profile"
        >
          {user.avatar ? (
            <img src={user.avatar} alt="My Profile" />
          ) : (
            <User size={22} />
          )}
        </button>

        <button
          className="icon-btn"
          onClick={logout}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={17} />
        </button>
      </>
    ) : (
      <button
        className="write-btn"
        onClick={() => openAuth('login')}
      >
        <LogIn size={16} /> Sign in
      </button>
    )}
  </div>
</header>

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={16} /></button>
        </div>
      )}

    <aside className={`insta-sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}>
  <a className="insta-logo" href="#top"
    onClick={() => {
      setActiveArticle(null);
      setProfileOpen(false);
      setActiveView('home');
    }}>
    SL-HUB<span>.</span>
  </a>

  <button className={activeView === 'home' ? 'side-link active' : 'side-link'}
    onClick={() => {
      setActiveView('home');
      setActiveArticle(null);
      setProfileOpen(false);
    }}>
    <Home size={21} /> <span>Home</span>
  </button>

  <button className={activeView === 'explore' ? 'side-link active' : 'side-link'}
    onClick={() => {
      setActiveView('explore');
      setActiveArticle(null);
      setProfileOpen(false);
      setCategory('All');
    }}>
    <Compass size={21} /> <span>Explore</span>
  </button>

  <button className="side-link" onClick={startWriting}>
    <PlusSquare size={21} /> <span>Create</span>
  </button>

  <button className={activeView === 'saved' ? 'side-link active' : 'side-link'}
    onClick={() => {
      setActiveView('saved');
      setActiveArticle(null);
      setProfileOpen(false);
    }}>
    <BookmarkCheck size={21} /> <span>Saved</span>
  </button>

  <button className={activeView === 'messages' ? 'side-link active' : 'side-link'}
  onClick={() => {
    if (!user) {
      openAuth('login');
      return;
    }
    setActiveView('messages');
    setActiveArticle(null);
    setProfileOpen(false);
  }}>
  <MessageCircle size={21} /> <span>Messages</span>
</button>

  {isAdmin && (
    <button className="side-link" onClick={() => {
      setAdminOpen(value => !value);
      setActiveView('home');
      setProfileOpen(false);
    }}>
      <Shield size={21} /> <span>Admin review</span>
    </button>
  )}
</aside>
      {activeArticle ? (
        <main className="article-view">
          <button className="back" onClick={closeArticle}>
            <ChevronLeft size={16} /> Back to stories
          </button>
          <div className={`article-art ${activeArticle.color}`}>
            {activeArticle.coverImage
              ? <img src={activeArticle.coverImage} alt="" />
              : <span>{categoryEmoji(activeArticle.category)}</span>}
            <div>{activeArticle.category}</div>
          </div>
          <article>
            <header className="article-hero">
              <span className="eyebrow">{activeArticle.category}</span>
              <h1>{activeArticle.title}</h1>
              <p>{activeArticle.excerpt}</p>
              <div className="byline">
                <span className="avatar">{initials(activeArticle.author)}</span>
                <div>
                  <strong>{activeArticle.author}</strong>
                  <small>{activeArticle.date}</small>
                </div>
              </div>
            </header>
            <div className="article-copy">
              {activeArticle.content
                ? activeArticle.content.split(/\n{2,}/).map((paragraph, index) =>
                    <p key={index}>{paragraph}</p>)
                                : <p>The author has not added the full story yet.</p>}
            </div>

            <div className="article-actions">
  <button onClick={() => toggleInList(activeArticle.id, liked, setLiked)}>
    <Heart size={17} fill={liked.includes(activeArticle.id) ? 'currentColor' : 'none'} />
    {liked.includes(activeArticle.id) ? 'Liked' : 'Like'}
  </button>

  <button onClick={() => toggleInList(activeArticle.id, saved, setSaved)}>
    <Bookmark size={17} fill={saved.includes(activeArticle.id) ? 'currentColor' : 'none'} />
    {saved.includes(activeArticle.id) ? 'Saved' : 'Save'}
  </button>

  {(user?.role === 'admin' ||
    String(activeArticle.authorId) === String(user?._id || user?.id)) && (
    <button
      className="delete-story-btn"
      onClick={() => deleteArticle(activeArticle)}
    >
      <Trash2 size={17} />
      Delete story
    </button>
  )}
</div>

            <section className="comments-section">
              <div className="comments-heading">
                <div>
                  <span className="eyebrow">JOIN THE DISCUSSION</span>
                  <h2>Comments ({comments.length})</h2>
                </div>
                <MessageCircle size={23} />
              </div>

              <form className="comment-form" onSubmit={submitComment}>
                <textarea
                  value={commentText}
                  onChange={event => setCommentText(event.target.value)}
                  placeholder={user ? 'Share your thoughts...' : 'Sign in to join the discussion...'}
                  maxLength={1000}
                  rows={3}
                />

                <div className="comment-form-footer">
                  <small>{commentText.length}/1000</small>
                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={commentBusy || !commentText.trim()}
                  >
                    {commentBusy ? 'Posting...' : 'Post comment'}
                    <Send size={16} />
                  </button>
                </div>
              </form>

              <div className="comments-list">
                {commentsLoading ? (
                  <p className="comments-empty">Loading comments...</p>
                ) : comments.length === 0 ? (
                  <p className="comments-empty">
                    No comments yet. Start the discussion!
                  </p>
                ) : (
                  comments.map(comment => {
                    const commentUser = comment.user || {};
                    const isOwner =
                      String(commentUser._id) === String(user?._id || user?.id);

                    return (
                      <div className="comment-card" key={comment._id}>
                        <div className="comment-avatar">
                          {commentUser.avatar ? (
                            <img src={commentUser.avatar} alt="" />
                          ) : (
                            initials(commentUser.name || 'SL')
                          )}
                        </div>

                        <div className="comment-body">
                          <div className="comment-top">
                            <strong>
                              {commentUser.name || 'SLHUB User'}
                            </strong>

                            {(isOwner || isAdmin) && (
                              <button
                                type="button"
                                className="comment-delete"
                                onClick={() => deleteComment(comment._id)}
                              >
                                <Trash2 size={14} />
                                Delete
                              </button>
                            )}
                          </div>

                          <p>{comment.text}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

          </article>
        </main>
            ) : profileOpen ? (
        <Profile
  user={user}
  username={profileUsername}
  dark={dark}
  request={request}
  onUserUpdate={setUser}
  onBack={() => {
    setProfileOpen(false);
    setProfileUsername(null);
  }}
/>
                  ) : activeView === 'messages' ? (
        <main className="messages-page">
  
          <div className="messages-layout">
  <aside className={`messages-inbox ${mobileChatOpen ? 'mobile-hidden' : ''}`}>

  <label className="chat-search">
    <Search size={17} />
    <input
      type="text"
      placeholder="Search conversations..."
    />
  </label>

  <div className="conversation-list">
    {demoChats.map(chat => (
      <button
        key={chat.id}
        className={`conversation-item ${
          selectedChat?.id === chat.id ? 'selected' : ''
        }`}
        onClick={() => {
  setSelectedChat(chat);

  if (window.innerWidth <= 760) {
    setMobileChatOpen(true);
  }
}}
      >
        <div className="conversation-avatar">
          {chat.avatar
            ? <img src={chat.avatar} alt="" />
            : <span>{chat.name.charAt(0)}</span>}
          {chat.online && <i className="online-dot" />}
        </div>

        <div className="conversation-details">
          <div className="conversation-top">
            <strong>{chat.name}</strong>
            <small>{chat.time}</small>
          </div>
          <div className="conversation-bottom">
            <span>{chat.lastMessage}</span>
            {chat.unread > 0 && (
              <b className="unread-badge">{chat.unread}</b>
            )}
          </div>
        </div>
      </button>
    ))}
  </div>
</aside>
            <section className={`chat-panel ${mobileChatOpen ? 'mobile-chat-active' : ''}`}>
  {selectedChat ? (
    <div className="chat-window">

      <header className="chat-topbar">
        <button
          className="chat-back-btn"
          onClick={() => setMobileChatOpen(false)}
          aria-label="Back to conversations"
        >
          <ChevronLeft size={21} />
        </button>

        <div className="conversation-avatar">
          <span>{selectedChat.name.charAt(0)}</span>
          {selectedChat.online && <i className="online-dot" />}
        </div>

        <div className="chat-user-info">
          <strong>{selectedChat.name}</strong>
          <small>
            {selectedChat.online ? 'Online' : selectedChat.username}
          </small>
        </div>
      </header>

      <div className="chat-messages">
        <div className="chat-start-info">
          <div className="conversation-avatar large">
            <span>{selectedChat.name.charAt(0)}</span>
          </div>
          <h3>{selectedChat.name}</h3>
          <p>{selectedChat.username}</p>
          <small>This is the beginning of your conversation.</small>
        </div>
      </div>

      <form
        className="chat-input-area"
        onSubmit={event => event.preventDefault()}
      >
        <input
          type="text"
          placeholder="Message..."
          disabled
        />
        <button type="button" disabled aria-label="Send message">
          <Send size={19} />
        </button>
      </form>

    </div>
  ) : (
    <div className="chat-empty">
      <div className="chat-empty-icon">
        <MessageCircle size={34} />
      </div>
      <h2>Your messages</h2>
      <p>Select a conversation to start chatting.</p>
    </div>
  )}
</section>
          </div>
        </main>
      ) : (
        <main id="top">
          {activeView === 'home' && (
  <section className="hero">
            <div className="hero-copy">
              <span className="pill"><Sparkles size={14} /> IDEAS THAT MOVE YOU</span>
              <h1>Stories worth<br /><span>staying for.</span></h1>
              <p>Discover fresh perspectives, useful ideas and stories from a community that loves to create.</p>
              <div className="hero-cta">
                <a className="primary-btn" href="#discover">
                  Explore stories <ArrowUpRight size={17} />
                </a>
                <button className="text-btn" onClick={startWriting}>
                  <PenLine size={16} /> Share your story
                </button>
              </div>
              <div className="hero-stats">
                <div><b>{articles.length}</b><small>Published stories</small></div>
                <div><b>{CATEGORIES.length - 1}</b><small>Categories</small></div>
                <div><b>Open</b><small>For creators</small></div>
              </div>
            </div>

            <div className="hero-visual" aria-label="SLHUB creative community illustration">
              <div className="visual-glow" />
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="visual-core">
                <span>SL</span>
                <small>CREATE · READ · SHARE</small>
              </div>
              <div className="floating-card card-top">
                <Flame size={22} />
                <div><b>Fresh ideas</b><small>Made by the community</small></div>
              </div>
              <div className="floating-card card-bottom">
                <BookOpen size={22} />
                <div><b>New perspectives</b><small>One story at a time</small></div>
              </div>
            </div>
          </section>
       )}
          
          {activeView === 'home' && (
  <section className="category-strip" id="categories">
            <div>
              <span className="section-kicker">EXPLORE BY INTEREST</span>
            </div>
            <div className="cat-list">
              {CATEGORIES.map(item => (
                <button key={item}
                  className={category === item ? 'cat active' : 'cat'}
                  onClick={() => setCategory(item)}>
                  {item}
                </button>
              ))}
            </div>
          </section>
     )}
          
          <section className={`stories-section ${activeView === 'saved' ? 'saved-page' : ''}`} id="discover">
  <div className="section-heading">
    <div>
      <span className="section-kicker">
        <span className="live-dot" /> THE SLHUB COLLECTION
      </span>
      <h2>
        {activeView === 'saved'
          ? 'Saved stories'
          : activeView === 'explore'
            ? 'Explore'
            : 'Discover stories'}
        <span className="brand-dot">.</span>
      </h2>
      <p>
        {activeView === 'saved'
          ? `${displayArticles.length} stories saved for later.`
          : 'Thoughts, guides and ideas worth your time.'}
      </p>
    </div>
    <div className="sort-note">
      <Clock3 size={15} /> Latest stories
    </div>
  </div>

  {loading ? (
    <div className="empty">
      <p>Loading stories from SLHUB...</p>
    </div>
  ) : displayArticles.length === 0 ? (
    <div className="empty saved-empty">
      <Bookmark size={30} />
      <h3>
        {activeView === 'saved'
          ? 'No saved stories yet'
          : query || category !== 'All'
            ? 'No matching stories'
            : 'The first story starts here'}
      </h3>
      <p>
        {activeView === 'saved'
          ? 'Stories you bookmark will appear here.'
          : query || category !== 'All'
            ? 'Try a different search or choose another category.'
            : 'There are no published stories yet. Sign in and share the first one.'}
      </p>
      {activeView === 'saved' ? (
        <button className="text-btn" onClick={() => setActiveView('explore')}>
          Explore stories <ArrowUpRight size={16} />
        </button>
      ) : (query || category !== 'All') && (
        <button className="text-btn" onClick={() => {
          setQuery('');
          setCategory('All');
        }}>
          Clear filters
        </button>
      )}
    </div>
  ) : (
    <div className={`story-grid ${activeView === 'saved' ? 'saved-story-grid' : ''}`}>
      {displayArticles.map(article => (
        <article className="story-card" key={article.id}>
          <button
            className={`story-art ${article.color}`}
            onClick={() => setActiveArticle(article)}
            aria-label={`Read ${article.title}`}
          >
            {article.coverImage
              ? <img src={article.coverImage} alt="" />
              : <span className="art-symbol">{categoryEmoji(article.category)}</span>}
            <span className="art-tag">{article.category}</span>
            <ArrowUpRight className="art-arrow" size={20} />
          </button>

          <div className="story-content">
            <div className="post-author">
              <button
                type="button"
                className="post-avatar"
                onClick={() => {
                  if (!article.authorUsername) return;
                  setActiveArticle(null);
                  setProfileUsername(article.authorUsername);
                  setProfileOpen(true);
                  setMenuOpen(false);
                }}
                aria-label={`Open ${article.author}'s profile`}
              >
                {article.authorAvatar ? (
                  <img src={article.authorAvatar} alt="" />
                ) : (
                  initials(article.author)
                )}
              </button>

              <div>
                <button
                  type="button"
                  className="post-author-name"
                  onClick={() => {
                    if (!article.authorUsername) return;
                    setActiveArticle(null);
                    setProfileUsername(article.authorUsername);
                    setProfileOpen(true);
                    setMenuOpen(false);
                  }}
                >
                  <strong>{article.author}</strong>
                </button>
                <small>{article.date}</small>
              </div>
            </div>

            <span className="eyebrow">{article.category}</span>

            <button
              className="story-title"
              onClick={() => setActiveArticle(article)}
            >
              {article.title}
            </button>

            <p>
              {article.excerpt || 'Open this story to read more from the SLHUB community.'}
            </p>

            <div className="story-meta">
              <span className="mini-avatar">{initials(article.author)}</span>
              <b>{article.author}</b>
              <span>· {article.date}</span>

              <div className="meta-actions">
                <button
                  aria-label="Like story"
                  onClick={() => toggleInList(article.id, liked, setLiked)}
                >
                  <Heart
                    size={16}
                    fill={liked.includes(article.id) ? 'currentColor' : 'none'}
                  />
                </button>

                <button
                  aria-label="Save story"
                  onClick={() => toggleInList(article.id, saved, setSaved)}
                >
                  <Bookmark
                    size={16}
                    fill={saved.includes(article.id) ? 'currentColor' : 'none'}
                  />
                </button>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  )}
</section>

          <section className="writer-banner" id="writers">
            <div className="writer-icon"><PenLine size={24} /></div>
            <div>
              <span className="eyebrow">YOUR VOICE MATTERS</span>
              <h2>Have a story to share?</h2>
              <p>Turn your ideas into something people can discover.</p>
            </div>
            <button className="primary-btn" onClick={startWriting}>
              Start writing <ArrowUpRight size={17} />
            </button>
          </section>

          {isAdmin && (
            <section className="admin-section">
              <button className="admin-toggle" onClick={() => setAdminOpen(value => !value)}>
                <Shield size={18} />
                Admin review
                <span>{pending.length} pending</span>
              </button>
              {adminOpen && (
                <div className="pending-list">
                  {pending.length === 0 ? (
                    <div className="empty">No stories are waiting for review.</div>
                  ) : pending.map(item => (
                    <div className="pending-card" key={item.id}>
                      <div>
                        <span className="eyebrow">{item.category || 'Story'} · {item.authorName}</span>
                        <h3>{item.title}</h3>
                        <p>{item.excerpt || 'No description provided.'}</p>
                      </div>
                      <div className="review-actions">
                        <button className="approve-btn" disabled={busy}
                          onClick={() => updateArticleStatus(item.id, 'published')}>
                          <Check size={15} /> Approve
                        </button>
                        <button className="reject-btn" disabled={busy}
                          onClick={() => updateArticleStatus(item.id, 'rejected')}>
                          <X size={15} /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      )}

      <footer>
        <a className="footer-brand brand" href="#top" onClick={() => setActiveArticle(null)}>
          <span className="brand-mark">SL</span> SL-HUB<span className="brand-dot">.</span>
        </a>
        <span>A space for ideas, stories and curious minds.</span>
        <span>© {new Date().getFullYear()} SLHUB</span>
      </footer>

      {authOpen && (
        <div className="modal-backdrop" onMouseDown={() => setAuthOpen(false)}>
          <section className="write-modal" role="dialog" aria-modal="true"
            aria-labelledby="auth-title" onMouseDown={event => event.stopPropagation()}>
            <button className="close" onClick={() => setAuthOpen(false)} aria-label="Close">
              <X size={19} />
            </button>
            <div className="writer-icon"><LogIn size={22} /></div>
            <span className="eyebrow">WELCOME TO SLHUB</span>
            <h2 id="auth-title">{authMode === 'login' ? 'Welcome back.' : 'Create your account.'}</h2>
            <p className="modal-note">
              {authMode === 'login'
                ? 'Sign in to submit stories and manage your reading list.'
                : 'Join the community and share your ideas with readers.'}
            </p>
            <form onSubmit={submitAuth}>
              {authError && (
  <div className="auth-error" role="alert">
    {authError}
  </div>
)}
              {authMode === 'register' && (
                <label>
                  Your name
                  <input required minLength="2" maxLength="60"
                    value={authForm.name}
                    onChange={event => setAuthForm({ ...authForm, name: event.target.value })}
                    placeholder="Enter your name" />
                </label>
              )}
              <label>
                Email address
                <input type="email" required autoComplete="email"
                  value={authForm.email}
                  onChange={event => setAuthForm({ ...authForm, email: event.target.value })}
                  placeholder="you@example.com" />
              </label>
              <label>
                Password
                <input type="password" required minLength={authMode === 'register' ? 8 : 1}
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  value={authForm.password}
                  onChange={event => setAuthForm({ ...authForm, password: event.target.value })}
                  placeholder={authMode === 'register' ? 'At least 8 characters' : 'Enter your password'} />
              </label>
              <button className="primary-btn submit" type="submit" disabled={busy}>
                {busy ? 'Please wait...' : authMode === 'login' ? 'Sign in' : 'Create account'}
                <ArrowUpRight size={16} />
              </button>
            </form>

{authMode === 'login' && (
  <div className="google-login-section">
    <div className="google-divider">
      <span>OR CONTINUE WITH</span>
    </div>

    <div
      id="google-signin-button"
      className="google-signin-button"
    ></div>
  </div>
)}

<button className="text-btn auth-switch"
              onClick={() => {
  setAuthError('');
  setAuthMode(mode => mode === 'login' ? 'register' : 'login');
}}
>
  {authMode === 'login' ? 'New to SLHUB? Create an account' : 'Already have an account? Sign in'}
            </button>
          </section>
        </div>
      )}

      {writeOpen && (
        <div className="modal-backdrop" onMouseDown={() => setWriteOpen(false)}>
          <section className="write-modal" role="dialog" aria-modal="true"
            aria-labelledby="write-title" onMouseDown={event => event.stopPropagation()}>
            <button className="close" onClick={() => setWriteOpen(false)} aria-label="Close">
              <X size={19} />
            </button>
            <div className="writer-icon"><PenLine size={22} /></div>
            <span className="eyebrow">CONTRIBUTE TO SLHUB</span>
            <h2 id="write-title">Write your story.</h2>
            <p className="modal-note">Submissions are reviewed before they appear publicly.</p>
            <form onSubmit={submitStory}>
              <label>
                Story title
                <input required minLength="3" maxLength="120"
                  value={draft.title}
                  onChange={event => setDraft({ ...draft, title: event.target.value })}
                  placeholder="Give your story a title" />
              </label>
              <label>
                Category
                <select value={draft.category}
                  onChange={event => setDraft({ ...draft, category: event.target.value })}>
                  {CATEGORIES.filter(item => item !== 'All').map(item =>
                    <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label>
                Short description
                <textarea required rows="2" maxLength="300"
                  value={draft.excerpt}
                  onChange={event => setDraft({ ...draft, excerpt: event.target.value })}
                  placeholder="Summarise your story in a few lines" />
              </label>
              <label>
                Full story
                <textarea required rows="7" minLength="20"
                  value={draft.content}
                  onChange={event => setDraft({ ...draft, content: event.target.value })}
                  placeholder="Start writing here..." />
              </label>
              <label>
                Tags (optional, comma separated)
                <input value={draft.tags}
                  onChange={event => setDraft({ ...draft, tags: event.target.value })}
                  placeholder="news, ideas, guide" />
              </label>
              <button className="primary-btn submit" type="submit" disabled={busy}>
                {busy ? 'Submitting...' : 'Submit for review'} <ArrowUpRight size={16} />
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function categoryEmoji(category = '') {
  const icons = {
    technology: '⌘',
    gaming: '🎮',
    anime: '✦',
    education: '📚',
    entertainment: '▶',
    lifestyle: '☀'
  };
  return icons[String(category).toLowerCase()] || '✧';
}
          
