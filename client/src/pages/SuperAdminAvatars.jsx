import { useEffect, useState, useRef } from 'react';
import { Upload, Trash2, Eye, EyeOff } from 'lucide-react';
import { api } from '../api.js';
import { compressAvatarFile } from '../utils/avatarImage.js';

const CATEGORIES = ['Minimal', 'Campus', 'Engineering', 'Abstract', 'Other'];

export function SuperAdminAvatars() {
  const [avatars, setAvatars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('Minimal');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const fileRef = useRef(null);

  const loadAvatars = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listAvatars({ includeInactive: 'true' });
      setAvatars(res.data?.items || []);
    } catch (err) {
      setError(err.message || 'Could not load avatars.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAvatars();
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const compressed = await compressAvatarFile(file);
      setImageDataUrl(compressed);
    } catch (err) {
      setError(err.message || 'Could not process image.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!label.trim() || !imageDataUrl) {
      setError('Provide a label and select a PNG, JPEG, or WebP image.');
      return;
    }
    setError('');
    setFeedback('');
    setSaving(true);
    try {
      await api.createAvatar({
        label: label.trim(),
        category,
        imageDataUrl,
        isActive: true,
        displayOrder: avatars.length,
      });
      setLabel('');
      setImageDataUrl('');
      setFeedback('Avatar added to student gallery.');
      await loadAvatars();
    } catch (err) {
      setError(err.message || 'Could not add avatar.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (avatar) => {
    setError('');
    try {
      await api.updateAvatar(avatar._id, { isActive: !avatar.isActive });
      await loadAvatars();
    } catch (err) {
      setError(err.message || 'Could not update avatar status.');
    }
  };

  const handleDelete = async (avatar) => {
    setError('');
    try {
      await api.deleteAvatar(avatar._id);
      await loadAvatars();
    } catch (err) {
      setError(err.message || 'Could not delete avatar.');
    }
  };

  return (
    <div className="space-y-10">
      <header className="border-b border-[#E2ECFF] pb-6">
        <p className="aroha-eyebrow">Super Admin · Identity</p>
        <h1 className="aroha-heading mt-2 text-3xl sm:text-4xl">Avatar Gallery</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#475569]">
          Upload official avatars shown inside the student profile picker. Only active avatars appear as options when users click Choose Avatar.
        </p>
      </header>

      <section className="rounded-2xl border border-[#E2ECFF] bg-white p-6">
        <h2 className="text-base font-semibold text-[#0A1628]">Add new curated avatar</h2>
        <form onSubmit={handleCreate} className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr_1fr_auto] sm:items-end">
          <div className="flex flex-col items-center gap-2">
            <div className="h-16 w-16 overflow-hidden rounded-full border border-[#E2ECFF] bg-[#F8FAFF]">
              {imageDataUrl ? (
                <img src={imageDataUrl} alt="Avatar preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#94A3B8]">
                  <Upload className="h-5 w-5" strokeWidth={1.75} />
                </div>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="sr-only"
              id="admin-avatar-file"
            />
            <label
              htmlFor="admin-avatar-file"
              className="cursor-pointer text-xs font-medium text-[#2563EB] hover:underline"
            >
              {uploading ? 'Compressing...' : imageDataUrl ? 'Replace' : 'Choose image'}
            </label>
          </div>

          <div>
            <label htmlFor="avatar-label" className="mb-1.5 block text-xs font-medium text-[#475569]">
              Label
            </label>
            <input
              id="avatar-label"
              type="text"
              maxLength={60}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., Campus Scholar"
              className="aroha-input"
              required
            />
          </div>

          <div>
            <label htmlFor="avatar-category" className="mb-1.5 block text-xs font-medium text-[#475569]">
              Category
            </label>
            <select
              id="avatar-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="aroha-input bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving || uploading || !imageDataUrl}
            className="aroha-btn-primary py-2.5 text-xs disabled:opacity-50"
          >
            {saving ? 'Adding...' : 'Publish avatar'}
          </button>
        </form>

        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        )}
        {feedback && (
          <p role="status" className="mt-4 text-sm font-medium text-[#2563EB]">
            {feedback}
          </p>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="aroha-eyebrow">Published &amp; Hidden Avatars ({avatars.length})</h2>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-[#475569]">Loading gallery...</p>
        ) : avatars.length === 0 ? (
          <div className="rounded-2xl border border-[#E2ECFF] bg-[#F8FAFF] p-10 text-center">
            <p className="text-sm font-medium text-[#0A1628]">No avatars uploaded yet</p>
            <p className="mt-1 text-xs text-[#475569]">
              Upload PNG, JPEG, or WebP images above to populate the student avatar picker.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {avatars.map((avatar) => (
              <div
                key={avatar._id}
                className={`rounded-xl border p-4 transition ${
                  avatar.isActive
                    ? 'border-[#E2ECFF] bg-white'
                    : 'border-[#E2ECFF] bg-[#F8FAFF] opacity-75'
                }`}
              >
                <div className="mx-auto h-20 w-20 overflow-hidden rounded-full border border-[#E2ECFF] bg-[#F8FAFF]">
                  <img
                    src={avatar.imageDataUrl}
                    alt={avatar.label}
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-3 truncate text-center text-sm font-semibold text-[#0A1628]">
                  {avatar.label}
                </p>
                <p className="text-center text-xs text-[#475569]">
                  {avatar.category} · {avatar.isActive ? 'Active' : 'Hidden'}
                </p>
                <div className="mt-3 flex items-center justify-center gap-2 border-t border-[#E2ECFF] pt-3">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(avatar)}
                    title={avatar.isActive ? 'Hide from picker' : 'Show in picker'}
                    className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2ECFF] bg-white text-[#475569] hover:text-[#2563EB]"
                  >
                    {avatar.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(avatar)}
                    title="Delete avatar"
                    className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2ECFF] bg-white text-[#475569] hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default SuperAdminAvatars;
