```javascript
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || true
}));

app.use(express.json({ limit: '2mb' }));

// USER MODEL
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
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
    required: true
  },
  role: {
    type: String,
    enum: ['reader', 'writer', 'admin'],
    default: 'writer'
  }
}, { timestamps: true });


// ARTICLE MODEL
const ArticleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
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
  tags: [String]
}, { timestamps: true });

const User = mongoose.model('User', UserSchema);
const Article = mongoose.model('Article', ArticleSchema);


// AUTHENTICATION MIDDLEWARE
const auth = (req, res, next) => {
  try {
    const header = req.headers.authorization || '';

    if (!header.startsWith('Bearer ')) {
      throw new Error('Missing token');
    }

    req.user = jwt.verify(
      header.slice(7),
      process.env.JWT_SECRET
    );

    next();
  } catch {
    return res.status(401).json({
      error: 'Authentication required'
    });
  }
};


// ADMIN MIDDLEWARE
const admin = (req, res, next) => {
  if (req.user.role === 'admin') {
    return next();
  }

  return res.status(403).json({
    error: 'Admin access required'
  });
};


// HEALTH CHECK
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    app: 'SLHUB API'
  });
});


// REGISTER
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !password ||
      password.length < 8
    ) {
      return res.status(400).json({
        error: 'Provide name, email and a password of at least 8 characters'
      });
    }

    const normalized = email.trim().toLowerCase();

    if (await User.findOne({ email: normalized })) {
      return res.status(409).json({
        error: 'Email already registered'
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalized,
      passwordHash: await bcrypt.hash(password, 12)
    });

    res.status(201).json({
      message: 'Account created',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (e) {
    console.error('Registration error:', e.message);

    res.status(500).json({
      error: 'Could not create account'
    });
  }
});


// LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const user = await User.findOne({
      email: (req.body.email || '').trim().toLowerCase()
    });

    if (
      !user ||
      !await bcrypt.compare(
        req.body.password || '',
        user.passwordHash
      )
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

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (e) {
    console.error('Login error:', e.message);

    res.status(500).json({
      error: 'Could not sign in'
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
      .populate('author', 'name')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json(articles);

  } catch (e) {
    console.error('Article loading error:', e.message);

    res.status(500).json({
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

    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({
        error: 'Title and story content are required'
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
      tags,
      author: req.user.id,
      status: req.user.role === 'admin'
        ? 'published'
        : 'pending'
    });

    res.status(201).json({
      message: article.status === 'published'
        ? 'Published'
        : 'Submitted for review',
      article
    });

  } catch (e) {
    console.error('Article submission error:', e.message);

    res.status(500).json({
      error: 'Could not submit story'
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
      const allowed = ['published', 'rejected'];

      if (!allowed.includes(req.body.status)) {
        return res.status(400).json({
          error: 'Invalid status'
        });
      }

      const article = await Article.findByIdAndUpdate(
        req.params.id,
        { status: req.body.status },
        { new: true }
      );

      if (!article) {
        return res.status(404).json({
          error: 'Article not found'
        });
      }

      res.json(article);

    } catch (e) {
      console.error('Admin update error:', e.message);

      res.status(400).json({
        error: 'Invalid article ID or request'
      });
    }
  }
);


// ADMIN: PENDING ARTICLES
app.get('/api/admin/pending', auth, admin, async (req, res) => {
  try {
    const articles = await Article.find({
      status: 'pending'
    })
      .populate('author', 'name email')
      .sort({ createdAt: 1 });

    res.json(articles);

  } catch (e) {
    console.error('Pending articles error:', e.message);

    res.status(500).json({
      error: 'Could not load pending articles'
    });
  }
});


// FRONTEND STATIC FILES
const __dirname = path.dirname(
  fileURLToPath(import.meta.url)
);

const distPath = path.resolve(__dirname, '../dist');

app.use(express.static(distPath));


// EXPRESS 5 FRONTEND FALLBACK
app.get('/{*splat}', (req, res) => {
  res.sendFile(
    path.join(distPath, 'index.html'),
    err => {
      if (err) {
        console.error('Frontend file error:', err.message);

        res.status(404).send(
          'SLHUB frontend is not built yet. Run npm run build.'
        );
      }
    }
  );
});


// SERVER START
const port = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is missing');
}

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is missing');
}

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected successfully');

    app.listen(port, () => {
      console.log(`SLHUB server running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  });
```
