import React, { useEffect, useState } from 'react';
import Cropper from 'react-easy-crop';
import { ArrowLeft, Edit3, Save, X, BookOpen, User, Camera, Trash2 } from 'lucide-react';

async function getCroppedImage(imageSrc, pixelCrop) {
  const image = new Image();
  image.src = imageSrc;

  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });

  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  const ctx = canvas.getContext('2d');

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('Image cropping failed.'));
    }, 'image/jpeg', 0.9);
  });
}
export default function Profile({ user, dark, request, onUserUpdate, onBack }) {
  const fileInputRef = React.useRef(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [cropImage, setCropImage] = useState(null);
const [crop, setCrop] = useState({ x: 0, y: 0 });
const [zoom, setZoom] = useState(1);
const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [profile, setProfile] = useState(null);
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

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        setError('');

        const data = await request('/profile/me');

        setProfile(data.user);
        setArticles(data.articles || []);

        setForm({
          name: data.user.name || '',
          username: data.user.username || '',
          bio: data.user.bio || '',
          avatar: data.user.avatar || ''
        });
      } catch (err) {
        setError(err.message || 'Could not load your profile.');
      } finally {
        setLoading(false);
      }
    }

    if (user) loadProfile();
  }, [user?.id, request]);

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
      onUserUpdate(data.user);
      setEditing(false);
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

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

function onCropComplete(_, croppedPixels) {
  setCroppedAreaPixels(croppedPixels);
}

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
    setError(err.message || 'Could not save profile picture.');
  } finally {
    setUploadingAvatar(false);
  }
    }

  if (!file.type.startsWith('image/')) {
    setError('Please select an image file.');
    return;
  }

  if (file.size > 20 * 1024 * 1024) {
    setError('Image must be smaller than 20 MB.');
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

      setProfile(data.user);
      setForm(current => ({
        ...current,
        avatar: data.user.avatar || ''
      }));

      onUserUpdate(data.user);
    } catch (err) {
      setError(err.message || 'Could not upload profile picture.');
    } finally {
      setUploadingAvatar(false);
      event.target.value = '';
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
          <div className="profile-avatar-wrapper">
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
      <span className="profile-avatar-loading">Uploading...</span>
    )}
  </button>

  <input
    ref={fileInputRef}
    type="file"
    accept="image/*"
    hidden
    onChange={uploadAvatar}
  />
</div>

          <div className="profile-details">
            <h1>{profile.username ? `@${profile.username}` : profile.name}</h1>
            <h2>{profile.name}</h2>
            <p>{profile.bio || 'No bio added yet.'}</p>

            <div className="profile-stats">
              <span><strong>{articles.length}</strong> Posts</span>
              <span><strong>0</strong> Followers</span>
              <span><strong>0</strong> Following</span>
            </div>

            <button
              className="profile-edit-btn"
              onClick={() => setEditing(value => !value)}
            >
              {editing ? <X size={16} /> : <Edit3 size={16} />}
              {editing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>
        </div>

        {error && <p className="profile-error">{error}</p>}

        {editing && (
          <form className="profile-edit-form" onSubmit={saveProfile}>
            <label>
              Name
              <input
                value={form.name}
                maxLength={60}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />
            </label>

            <label>
              Username
              <input
                value={form.username}
                maxLength={20}
                onChange={e => setForm({ ...form, username: e.target.value })}
                placeholder="your_username"
                required
              />
            </label>

            <label>
              Bio
              <textarea
                value={form.bio}
                maxLength={160}
                onChange={e => setForm({ ...form, bio: e.target.value })}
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
        <h2><BookOpen size={21} /> Published Stories</h2>

        {articles.length === 0 ? (
          <p className="profile-empty">You haven't published any stories yet.</p>
        ) : (
          <div className="profile-post-grid">
            {articles.map(article => (
              <article className="profile-post" key={article._id}>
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
