import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import profileRoutes from './routes/profile.js';

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);
const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, '../dist');

// SECURITY
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginOpenerPolicy: {
    policy: 'same-origin-allow-popups'
  }
}));

if (process.env.CLIENT_ORIGIN) {
  app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
}

app.use(express.json({ limit: '2mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' }
});

// USER MODEL
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    unique: true,
    required: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
  type: String,
  required: false,
  default: null
},
googleId: {
  type: String,
  sparse: true,
  unique: true
},
  username: {
  type: String,
  trim: true,
  lowercase: true,
  unique: true,
  sparse: true
},
bio: {
  type: String,
  trim: true,
  maxlength: 160,
  default: ''
},
avatar: {
  type: String,
  default: ''
},
role: {
  type: String,
  enum: ['reader', 'writer', 'admin'],
  default: 'writer'
},
  followers: [{
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User'
}],
following: [{
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User'
}],
}, { timestamps: true });

// ARTICLE MODEL
const ArticleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    unique: true
  },
  excerpt: String,
  content: {
    type: String,
    required: true
  },
  category: String,
  coverImage: String,
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['draft', 'pending', 'published', 'rejected'],
    default: 'pending'
  },
  tags: [String], 
  
    comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    }
  }]
}, { timestamps: true });

const User = mongoose.model('User', UserSchema);
const Article = mongoose.model('Article', ArticleSchema);

// AUTHENTICATION
function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';

    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    req.user = jwt.verify(
      header.slice(7),
      process.env.JWT_SECRET
    );

    next();
  } catch {
    return res.status(401).json({
      error: 'Invalid or expired login session'
    });
  }
}

// CONNECT PROFILE ROUTES
profileRoutes(app, User, Article, auth);

// ADMIN ACCESS
function admin(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    return next();
  }

  return res.status(403).json({
    error: 'Admin access required'
  });
}

// HEALTH CHECK
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    app: 'SLHUB API'
  });
});

// REGISTER
app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      password.length < 8
    ) {
      return res.status(400).json({
        error: 'Provide your name, email and a password of at least 8 characters'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'Email already registered'
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12)
    });

    return res.status(201).json({
      message: 'Account created',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Email already registered'
      });
    }

    console.error('Registration error:', error.message);

    return res.status(500).json({
      error: 'Could not create account'
    });
  }
});

// LOGIN
app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const email = typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';

    const password = typeof req.body.password === 'string'
      ? req.body.password
      : '';

    const user = await User.findOne({ email });

    if (
      !user ||
      !await bcrypt.compare(password, user.passwordHash)
    ) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error.message);

    return res.status(500).json({
      error: 'Could not sign in'
    });
  }
});

// GOOGLE LOGIN
app.post('/api/auth/google', authLimiter, async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        error: 'Google credential is required'
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
      return res.status(401).json({
        error: 'Invalid Google account'
      });
    }

    const email = payload.email.toLowerCase();

    let user = await User.findOne({
      $or: [
        { googleId: payload.sub },
        { email }
      ]
    });

    if (!user) {
      user = await User.create({
        name: payload.name || 'SLHUB Reader',
        email,
        googleId: payload.sub,
        passwordHash: null
      });
    } else if (!user.googleId) {
      user.googleId = payload.sub;
      await user.save();
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Google login error:', error.message);

    return res.status(401).json({
      error: 'Google sign-in failed. Please try again.'
    });
  }
});

// GET PUBLISHED ARTICLES
app.get('/api/articles', async (req, res) => {
  try {
    const filter = {
      status: 'published'
    };

    if (req.query.category) {
      filter.category = String(req.query.category);
    }

    const articles = await Article.find(filter)
      .populate('author', 'name username avatar')
      .sort({ createdAt: -1 })
      .limit(100);

    return res.json(articles);
  } catch (error) {
    console.error('Article loading error:', error.message);

    return res.status(500).json({
      error: 'Could not load articles'
    });
  }
});

// SUBMIT ARTICLE
app.post('/api/articles', auth, async (req, res) => {
  try {
    const {
      title,
      excerpt,
      content,
      category,
      tags = []
    } = req.body;

    if (
      typeof title !== 'string' ||
      typeof content !== 'string' ||
      !title.trim() ||
      !content.trim()
    ) {
      return res.status(400).json({
        error: 'Title and story content are required'
      });
    }

    if (!Array.isArray(tags)) {
      return res.status(400).json({
        error: 'Tags must be a list'
      });
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') + '-' + Date.now();

    const article = await Article.create({
      title: title.trim(),
      slug,
      excerpt,
      content,
      category,
      tags: tags.filter(tag => typeof tag === 'string'),
      author: req.user.id,
      status: req.user.role === 'admin'
        ? 'published'
        : 'pending'
    });

    return res.status(201).json({
      message: article.status === 'published'
        ? 'Published'
        : 'Submitted for review',
      article
    });
  } catch (error) {
    console.error('Article submission error:', error.message);

    return res.status(500).json({
      error: 'Could not submit story'
    });
  }
});

// GET ARTICLE COMMENTS
app.get('/api/articles/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid article ID.' });
    }

    const article = await Article.findOne({
      _id: id,
      status: 'published'
    }).populate('comments.user', 'name username avatar');

    if (!article) {
      return res.status(404).json({ message: 'Article not found.' });
    }

    res.json({
      comments: article.comments || []
    });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ message: 'Failed to load comments.' });
  }
});


// ADD ARTICLE COMMENT
app.post('/api/articles/:id/comments', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const text = String(req.body.text || '').trim();

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid article ID.' });
    }

    if (!text) {
      return res.status(400).json({ message: 'Comment cannot be empty.' });
    }

    if (text.length > 1000) {
      return res.status(400).json({
        message: 'Comment cannot exceed 1000 characters.'
      });
    }

    const article = await Article.findOne({
      _id: id,
      status: 'published'
    });

    if (!article) {
      return res.status(404).json({ message: 'Article not found.' });
    }

    article.comments.push({
      user: req.user.id,
      text
    });

    await article.save();

    await article.populate('comments.user', 'name username avatar');

    const newComment = article.comments[article.comments.length - 1];

    res.status(201).json({
      message: 'Comment added successfully.',
      comment: newComment
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Failed to add comment.' });
  }
});


// DELETE OWN COMMENT (ADMIN CAN DELETE ANY COMMENT)
app.delete(
  '/api/articles/:articleId/comments/:commentId',
  auth,
  async (req, res) => {
    try {
      const { articleId, commentId } = req.params;

      if (
        !mongoose.isValidObjectId(articleId) ||
        !mongoose.isValidObjectId(commentId)
      ) {
        return res.status(400).json({ message: 'Invalid ID.' });
      }

      const article = await Article.findById(articleId);

      if (!article) {
        return res.status(404).json({ message: 'Article not found.' });
      }

      const comment = article.comments.id(commentId);

      if (!comment) {
        return res.status(404).json({ message: 'Comment not found.' });
      }

      const isOwner = comment.user.toString() === req.user.id;
      const isAdmin = req.user.role === 'admin';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message: 'You can only delete your own comments.'
        });
      }

      comment.deleteOne();
      await article.save();

      res.json({ message: 'Comment deleted successfully.' });
    } catch (error) {
      console.error('Delete comment error:', error);
      res.status(500).json({ message: 'Failed to delete comment.' });
    }
  }
);

// DELETE ARTICLE: AUTHOR OR ADMIN
app.delete('/api/articles/:id', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid article ID'
      });
    }

    const article = await Article.findById(req.params.id);

    if (!article) {
      return res.status(404).json({
        error: 'Story not found'
      });
    }

    const isAdmin = req.user.role === 'admin';
    const isAuthor = article.author &&
      article.author.toString() === req.user.id;

    if (!isAdmin && !isAuthor) {
      return res.status(403).json({
        error: 'You can only delete your own stories'
      });
    }

    await Article.findByIdAndDelete(req.params.id);

    return res.json({
      message: 'Story deleted successfully',
      id: req.params.id
    });
  } catch (error) {
    console.error('Article deletion error:', error.message);

    return res.status(500).json({
      error: 'Could not delete story'
    });
  }
});

// ADMIN: UPDATE ARTICLE STATUS
app.patch(
  '/api/admin/articles/:id/status',
  auth,
  admin,
  async (req, res) => {
    try {
      const allowedStatuses = ['published', 'rejected'];

      if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({
          error: 'Invalid status'
        });
      }

      const article = await Article.findByIdAndUpdate(
        req.params.id,
        { status: req.body.status },
        { new: true, runValidators: true }
      );

      if (!article) {
        return res.status(404).json({
          error: 'Article not found'
        });
      }

      return res.json(article);
    } catch (error) {
      console.error('Admin update error:', error.message);

      return res.status(400).json({
        error: 'Invalid article ID or request'
      });
    }
  }
);

// ADMIN: GET PENDING ARTICLES
app.get('/api/admin/pending', auth, admin, async (req, res) => {
  try {
    const articles = await Article.find({
      status: 'pending'
    })
      .populate('author', 'name email')
      .sort({ createdAt: 1 });

    return res.json(articles);
  } catch (error) {
    console.error('Pending articles error:', error.message);

    return res.status(500).json({
      error: 'Could not load pending articles'
    });
  }
});

// FRONTEND STATIC FILES
app.use(express.static(distPath));

// EXPRESS 5 FRONTEND FALLBACK
app.get('/{*splat}', (req, res) => {
  res.sendFile(
    path.join(distPath, 'index.html'),
    error => {
      if (error) {
        console.error('Frontend file error:', error.message);

        if (!res.headersSent) {
          res.status(404).send(
            'SLHUB frontend is not built yet. Run npm run build.'
          );
        }
      }
    }
  );
});

// START SERVER
async function startServer() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing');
  }

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  console.log('MongoDB connected successfully');

  app.listen(PORT, () => {
    console.log('SLHUB server running on port ' + PORT);
  });
}

startServer().catch(error => {
  console.error('Server startup failed:', error.message);
  process.exit(1);
});
