import React, { useEffect, useState } from 'react';
import Cropper from 'react-easy-crop';
import {
  ArrowLeft,
  Edit3,
  Save,
  X,
  BookOpen,
  User,
  Camera
} from 'lucide-react';

async function getCroppedImage(imageSrc, pixelCrop) {
  const image = new Image();
  image.src = imageSrc;

  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });

  const naturalWidth = image.naturalWidth;
  const naturalHeight = image.naturalHeight;

  const canvas = document.createElement('canvas');

  canvas.width = Math.round(pixelCrop.width);
  canvas.height = Math.round(pixelCrop.height);

  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not process the image.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

console.log('Crop pixels:', pixelCrop);
console.log('Original dimensions:', naturalWidth, naturalHeight);
  ctx.drawImage(
    image,
    Math.round(pixelCrop.x),
    Math.round(pixelCrop.y),
    Math.round(pixelCrop.width),
    Math.round(pixelCrop.height),
    0,
    0,
    canvas.width,
    canvas.height
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (blob) resolve(blob);
        else reject(new Error('Image cropping failed.'));
      },
      'image/jpeg',
      0.95
    );
  });
}

export default function Profile({
  user,
  username,
  dark,
  request,
  onUserUpdate,
  onBack
}) {
  const isOwnProfile = !username || username === user?.username;
  const fileInputRef = React.useRef(null);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [cropImage, setCropImage] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const [profile, setProfile] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
const [followLoading, setFollowLoading] = useState(false);
  const [articles, setArticles] = useState([]);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    username: '',
    bio: '',
    avatar: ''
  });

  // LOAD USER PROFILE
useEffect(() => {
  async function loadProfile() {
    try {
      setLoading(true);
      setError('');

      const endpoint = isOwnProfile
        ? '/profile/me'
        : `/profile/${encodeURIComponent(username)}`;

      const data = await request(endpoint);

      setProfile(data.user);
      setArticles(data.articles || []);

      const currentUserId = String(user?._id || user?.id || '');

      const followers = data.user.followers || [];

      setIsFollowing(
        followers.some(follower =>
          String(follower?._id || follower) === currentUserId
        )
      );

      setForm({
        name: data.user.name || '',
        username: data.user.username || '',
        bio: data.user.bio || '',
        avatar: data.user.avatar || ''
      });

    } catch (err) {
      setError(err.message || 'Could not load profile.');
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    loadProfile();
  } else {
    setLoading(false);
  }
}, [user?._id, user?.id, username, request, isOwnProfile]);

  async function saveProfile(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError('');

      const data = await request('/profile/me', {
        method: 'PUT',
        body: JSON.stringify(form)
      });

      setProfile(data.user);
      const currentUserId = String(user?._id || user?.id || '');

const followers = data.user.followers || [];

setIsFollowing(
  followers.some(follower =>
    String(follower?._id || follower) === currentUserId
  )
);
      onUserUpdate(data.user);
      setEditing(false);
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }
async function toggleFollow() {
  if (!profile || followLoading) return;

  try {
    setFollowLoading(true);

    const method = isFollowing ? 'DELETE' : 'POST';

    const data = await request(
      `/profile/${encodeURIComponent(profile.username)}/follow`,
      { method }
    );

    setIsFollowing(data.following);

    setProfile(current => ({
      ...current,
      followers: data.following
        ? [...(current.followers || []), user._id || user.id]
        : (current.followers || []).filter(follower =>
            String(follower?._id || follower) !==
            String(user._id || user.id)
          )
    }));
  } catch (err) {
    setError(err.message || 'Could not update follow status.');
  } finally {
    setFollowLoading(false);
  }
}
  // SELECT PROFILE IMAGE
  function uploadAvatar(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      event.target.value = '';
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError('Image must be smaller than 20 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setCropImage(reader.result);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
    };

    reader.onerror = () => {
      setError('Could not read this image.');
    };

    reader.readAsDataURL(file);
    event.target.value = '';
  }

  // CROP COMPLETION
  function onCropComplete(_, croppedPixels) {
    setCroppedAreaPixels(croppedPixels);
  }

  // SAVE CROPPED PROFILE IMAGE
  async function saveCroppedAvatar() {
    if (!cropImage || !croppedAreaPixels) {
      setError('Please adjust your image first.');
      return;
    }

    try {
      setUploadingAvatar(true);
      setError('');

      const croppedBlob = await getCroppedImage(
        cropImage,
        croppedAreaPixels
      );

      const formData = new FormData();

      formData.append(
        'avatar',
        croppedBlob,
        'profile-picture.jpg'
      );

      const data = await request('/profile/avatar', {
        method: 'POST',
        body: formData
      });

      setProfile(data.user);

      setForm(current => ({
        ...current,
        avatar: data.user.avatar || ''
      }));

      onUserUpdate(data.user);

      setCropImage(null);
      setCrop({ x: 0, y: 0 });
      setZoom(1);

    } catch (err) {
      setError(err.message || 'Could not upload profile picture.');
    } finally {
      setUploadingAvatar(false);
    }
  }

  const pageStyle = {
    minHeight: '80vh',
    padding: '35px 6%',
    color: dark ? '#f5f5f5' : '#171717'
  };

  if (loading) {
    return <main style={pageStyle}>Loading your profile...</main>;
  }

  if (!user) {
    return (
      <main style={pageStyle}>
        <button onClick={onBack}>← Back</button>
        <p>Please sign in to view your profile.</p>
      </main>
    );
  }

  if (!profile) {
    return (
      <main style={pageStyle}>
        <button onClick={onBack}>← Back</button>
        <p>{error || 'Profile unavailable.'}</p>
      </main>
    );
  }

  return (
    <main className="profile-page" style={pageStyle}>
      <button className="profile-back" onClick={onBack}>
        <ArrowLeft size={18} /> Back
      </button>

      <section className="profile-card">
  <div className="profile-heading">

    {/* PROFILE PICTURE */}
    <div className="profile-avatar-wrapper">
      {isOwnProfile ? (
        <button
          type="button"
          className="profile-avatar profile-avatar-selector"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingAvatar}
          title="Change profile picture"
        >
          {profile.avatar ? (
            <img src={profile.avatar} alt="Profile" />
          ) : (
            <User size={42} />
          )}

          <span className="profile-avatar-camera">
            <Camera size={17} />
          </span>

          {uploadingAvatar && (
            <span className="profile-avatar-loading">
              Uploading...
            </span>
          )}
        </button>
      ) : (
        <div className="profile-avatar">
          {profile.avatar ? (
            <img src={profile.avatar} alt="Profile" />
          ) : (
            <User size={42} />
          )}
        </div>
      )}

      {isOwnProfile && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={uploadAvatar}
        />
      )}
    </div>

    <div className="profile-details">
      <h1>
        {profile.username
          ? `@${profile.username}`
          : profile.name}
      </h1>

      <h2>{profile.name}</h2>

      <p>{profile.bio || 'No bio added yet.'}</p>

      <div className="profile-stats">
        <span>
          <strong>{articles.length}</strong> Posts
        </span>

        <span>
          <strong>{profile?.followers?.length || 0}</strong> Followers
        </span>

        <span>
          <strong>{profile?.following?.length || 0}</strong> Following
        </span>
      </div>

      {isOwnProfile ? (
        <button
          className="profile-edit-btn"
          onClick={() => setEditing(value => !value)}
        >
          {editing ? 'Cancel' : 'Edit Profile'}
        </button>
      ) : (
        <button
          className="profile-edit-btn"
          onClick={toggleFollow}
          disabled={followLoading}
        >
          {followLoading
            ? 'Please wait...'
            : isFollowing
              ? 'Following'
              : 'Follow'}
        </button>
      )}
    </div>
  </div>

  {error && (
    <p className="profile-error">{error}</p>
  )}

  {isOwnProfile && editing && (
          <form
            className="profile-edit-form"
            onSubmit={saveProfile}
          >
            <label>
              Name
              <input
                value={form.name}
                maxLength={60}
                onChange={e =>
                  setForm({ ...form, name: e.target.value })
                }
                required
              />
            </label>

            <label>
              Username
              <input
                value={form.username}
                maxLength={20}
                onChange={e =>
                  setForm({ ...form, username: e.target.value })
                }
                placeholder="your_username"
                required
              />
            </label>

            <label>
              Bio
              <textarea
                value={form.bio}
                maxLength={160}
                onChange={e =>
                  setForm({ ...form, bio: e.target.value })
                }
                placeholder="Tell everyone about yourself..."
              />
            </label>

            <button type="submit" disabled={saving}>
              <Save size={16} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </section>

      {/* INSTAGRAM STYLE CROP EDITOR */}
      {cropImage && (
        <div className="avatar-crop-overlay">
          <div className="avatar-crop-modal">

            <div className="avatar-crop-header">
              <button
                type="button"
                onClick={() => setCropImage(null)}
                disabled={uploadingAvatar}
              >
                Cancel
              </button>

              <h2>Adjust Profile Photo</h2>

              <button
                type="button"
                onClick={saveCroppedAvatar}
                disabled={uploadingAvatar || !croppedAreaPixels}
              >
                {uploadingAvatar ? 'Saving...' : 'Save'}
              </button>
            </div>

            <div className="avatar-crop-area">
              <Cropper
                image={cropImage}
                crop={crop}
                zoom={zoom}
                aspect={1}
                objectFit="horizontal-cover"
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>

            <div className="avatar-crop-zoom">
              <span>−</span>

              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                onChange={e => setZoom(Number(e.target.value))}
              />

              <span>+</span>
            </div>

            <p className="avatar-crop-hint">
              Drag to reposition · Pinch or slide to zoom
            </p>
          </div>
        </div>
      )}

      <section className="profile-posts">
        <h2>
          <BookOpen size={21} /> Published Stories
        </h2>

        {articles.length === 0 ? (
          <p className="profile-empty">
            You haven't published any stories yet.
          </p>
        ) : (
          <div className="profile-post-grid">
            {articles.map(article => (
              <article
                className="profile-post"
                key={article._id}
              >
                {article.coverImage && (
                  <img src={article.coverImage} alt="" />
                )}

                <div>
                  <small>{article.category || 'Story'}</small>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt || ''}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
