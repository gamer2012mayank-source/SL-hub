import express from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
export default function profileRoutes(app, User, Article, auth) {
  // CLOUDINARY CONFIGURATION
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });

  // PROFILE IMAGE UPLOAD
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 20 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed.'));
      }
    }
  });

    // UPLOAD PROFILE PICTURE
  app.post('/api/profile/avatar', auth, upload.single('avatar'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          error: 'Please select an image.'
        });
      }

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'sl-hub/avatars',
            resource_type: 'image',
            transformation: [
  {
    quality: 'auto',
    fetch_format: 'auto'
  }
]
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        stream.end(req.file.buffer);
      });

      const user = await User.findByIdAndUpdate(
        req.user.id,
        { avatar: result.secure_url },
        { new: true }
      ).select('-passwordHash -googleId');

      if (!user) {
        return res.status(404).json({
          error: 'User not found.'
        });
      }

      res.json({
        message: 'Profile picture updated!',
        user
      });

    } catch (error) {
  console.error('Avatar upload error:', error);

        res.status(500).json({
        error: error.message || 'Could not upload profile picture.'
      });
    }
  });
  
  // GET MY PROFILE
  app.get('/api/profile/me', auth, async (req, res) => {
    try {
      const user = await User.findById(req.user.id)
        .select('-passwordHash -googleId');

      if (!user) {
        return res.status(404).json({
          error: 'User not found'
        });
      }

      const articles = await Article.find({
        author: user._id,
        status: 'published'
      }).sort({ createdAt: -1 });

      res.json({
        user,
        articles,
        postsCount: articles.length
      });

    } catch (error) {
      res.status(500).json({
        error: 'Could not load profile'
      });
    }
  });

  // GET ANOTHER USER'S PROFILE
  app.get('/api/profile/:username', auth, async (req, res) => {
    try {
      const user = await User.findOne({
        username: req.params.username.toLowerCase()
      }).select('-passwordHash -googleId');

      if (!user) {
        return res.status(404).json({
          error: 'Profile not found'
        });
      }

      const articles = await Article.find({
        author: user._id,
        status: 'published'
      }).sort({ createdAt: -1 });

      res.json({
        user,
        articles,
        postsCount: articles.length
      });

    } catch (error) {
      res.status(500).json({
        error: 'Could not load profile'
      });
    }
  });

  // UPDATE MY PROFILE
  app.put('/api/profile/me', auth, async (req, res) => {
    try {
      const { name, username, bio, avatar } = req.body;

      if (
        typeof name !== 'string' ||
        typeof username !== 'string' ||
        typeof bio !== 'string' ||
        typeof avatar !== 'string'
      ) {
        return res.status(400).json({
          error: 'Invalid profile information'
        });
      }

      const cleanUsername = username.trim().toLowerCase();

      if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
        return res.status(400).json({
          error: 'Username must be 3–20 characters and use only letters, numbers or underscores'
        });
      }

      const existing = await User.findOne({
        username: cleanUsername,
        _id: { $ne: req.user.id }
      });

      if (existing) {
        return res.status(409).json({
          error: 'Username is already taken'
        });
      }

      const user = await User.findByIdAndUpdate(
        req.user.id,
        {
          name: name.trim().slice(0, 60),
          username: cleanUsername,
          bio: bio.trim().slice(0, 160),
          avatar: avatar.trim().slice(0, 500)
        },
        { new: true, runValidators: true }
      ).select('-passwordHash -googleId');

      if (!user) {
        return res.status(404).json({
          error: 'User not found'
        });
      }

      res.json({
        message: 'Profile updated successfully',
        user
      });

    } catch (error) {
      res.status(500).json({
        error: 'Could not update profile'
      });
    }
  });
  // FOLLOW A USER
  app.post('/api/profile/:username/follow', auth, async (req, res) => {
    try {
      const targetUser = await User.findOne({
        username: req.params.username.toLowerCase()
      });

      if (!targetUser) {
        return res.status(404).json({
          error: 'User not found'
        });
      }

      if (String(targetUser._id) === String(req.user.id)) {
        return res.status(400).json({
          error: 'You cannot follow yourself'
        });
      }

      await Promise.all([
        User.updateOne(
          { _id: req.user.id },
          { $addToSet: { following: targetUser._id } }
        ),
        User.updateOne(
          { _id: targetUser._id },
          { $addToSet: { followers: req.user.id } }
        )
      ]);

      const updatedUser = await User.findById(targetUser._id);

      res.json({
        message: 'User followed successfully',
        following: true,
        followersCount: updatedUser.followers?.length || 0
      });

    } catch (error) {
      console.error('Follow error:', error);
      res.status(500).json({
        error: 'Could not follow user'
      });
    }
  });

  // UNFOLLOW A USER
  app.delete('/api/profile/:username/follow', auth, async (req, res) => {
    try {
      const targetUser = await User.findOne({
        username: req.params.username.toLowerCase()
      });

      if (!targetUser) {
        return res.status(404).json({
          error: 'User not found'
        });
      }

      if (String(targetUser._id) === String(req.user.id)) {
        return res.status(400).json({
          error: 'You cannot unfollow yourself'
        });
      }

      await Promise.all([
        User.updateOne(
          { _id: req.user.id },
          { $pull: { following: targetUser._id } }
        ),
        User.updateOne(
          { _id: targetUser._id },
          { $pull: { followers: req.user.id } }
        )
      ]);

      const updatedUser = await User.findById(targetUser._id);

      res.json({
        message: 'User unfollowed successfully',
        following: false,
        followersCount: updatedUser.followers?.length || 0
      });

    } catch (error) {
      console.error('Unfollow error:', error);
      res.status(500).json({
        error: 'Could not unfollow user'
      });
    }
  });
}
