import { useEffect, useState, useRef } from 'react';
import PropTypes from 'prop-types';
import { X, Upload, Check, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../api.js';
import { compressAvatarFile } from '../utils/avatarImage.js';

export function AvatarPickerModal({ open, currentSelection, onClose, onApply }) {
  const [tab, setTab] = useState('gallery');
  const [avatars, setAvatars] = useState([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [galleryError, setGalleryError] = useState('');
  const [selectedId, setSelectedId] = useState(currentSelection?.avatarId || null);
  const [uploadedDataUrl, setUploadedDataUrl] = useState(
    currentSelection?.avatarSource === 'upload' ? currentSelection?.avatarUrl || null : null
  );
  const [uploadError, setUploadError] = useState('');
  const [processing, setProcessing] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setSelectedId(currentSelection?.avatarId || null);
    setUploadedDataUrl(
      currentSelection?.avatarSource === 'upload' ? currentSelection?.avatarUrl || null : null
    );
    setUploadError('');
    setGalleryError('');
    setTab(currentSelection?.avatarSource === 'upload' ? 'upload' : 'gallery');

    let active = true;
    setLoadingGallery(true);
    api
      .listAvatars()
      .then((res) => {
        if (!active) return;
        setAvatars(res.data?.items || []);
      })
      .catch((err) => {
        if (!active) return;
        setGalleryError(err.message || 'Could not load avatar gallery.');
      })
      .finally(() => {
        if (active) setLoadingGallery(false);
      });
    return () => {
      active = false;
    };
  }, [open, currentSelection]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setProcessing(true);
    try {
      const dataUrl = await compressAvatarFile(file);
      setUploadedDataUrl(dataUrl);
      setSelectedId(null);
    } catch (err) {
      setUploadError(err.message || 'Could not process image.');
    } finally {
      setProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmGallery = () => {
    const chosen = avatars.find((a) => String(a._id) === String(selectedId));
    if (!chosen) return;
    onApply({
      avatarSource: 'gallery',
      avatarId: chosen._id,
      avatarDataUrl: null,
      previewUrl: chosen.imageDataUrl,
    });
    onClose();
  };

  const handleConfirmUpload = () => {
    if (!uploadedDataUrl) return;
    onApply({
      avatarSource: 'upload',
      avatarId: null,
      avatarDataUrl: uploadedDataUrl,
      previewUrl: uploadedDataUrl,
    });
    onClose();
  };

  const handleRemove = () => {
    onApply({
      avatarSource: 'none',
      avatarId: null,
      avatarDataUrl: null,
      previewUrl: null,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1628]/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="aroha-surface w-full max-w-xl overflow-hidden rounded-2xl border border-[#E2ECFF] bg-white">
        <div className="flex items-start justify-between border-b border-[#E2ECFF] px-6 py-5">
          <div>
            <p className="aroha-eyebrow">Profile Photo</p>
            <h3 id="avatar-modal-title" className="aroha-heading mt-1 text-2xl">
              Choose your avatar
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close avatar picker"
            className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2ECFF] bg-white text-[#475569] transition hover:bg-[#F8FAFF] hover:text-[#0A1628]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Underline Tabs */}
        <div className="flex gap-6 border-b border-[#E2ECFF] px-6" role="tablist">
          {[
            { id: 'gallery', label: 'Choose Avatar' },
            { id: 'upload', label: 'Upload from Device' },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`focus-ring border-b-2 py-3 text-sm font-medium transition ${
                  active
                    ? 'border-[#2563EB] text-[#2563EB]'
                    : 'border-transparent text-[#475569] hover:text-[#0A1628]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-6 py-6">
          {tab === 'gallery' ? (
            loadingGallery ? (
              <p className="py-12 text-center text-sm text-[#475569]">Loading curated avatars...</p>
            ) : galleryError ? (
              <p role="alert" className="py-8 text-center text-sm text-[#475569]">
                {galleryError}
              </p>
            ) : avatars.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#EBF2FF] text-[#2563EB]">
                  <Sparkles className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <p className="mt-4 text-sm font-semibold text-[#0A1628]">
                  No official avatars published yet
                </p>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#475569]">
                  Curated avatars uploaded by Super Admins will appear here automatically. You can upload a photo from your device in the meantime.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('upload')}
                  className="aroha-btn-secondary mt-5 py-2 text-xs"
                >
                  Upload from device
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-4 sm:grid-cols-4">
                {avatars.map((avatar) => {
                  const isSelected = String(selectedId) === String(avatar._id);
                  return (
                    <button
                      key={avatar._id}
                      type="button"
                      onClick={() => {
                        setSelectedId(avatar._id);
                        setUploadedDataUrl(null);
                      }}
                      className={`focus-ring group flex flex-col items-center gap-2 rounded-xl border p-3 transition ${
                        isSelected
                          ? 'border-[#93C5FD] bg-[#EBF2FF]'
                          : 'border-[#E2ECFF] bg-white hover:bg-[#F8FAFF]'
                      }`}
                    >
                      <div className="relative h-16 w-16 overflow-hidden rounded-full border border-[#E2ECFF] bg-[#F8FAFF]">
                        <img
                          src={avatar.imageDataUrl}
                          alt={avatar.label}
                          className="h-full w-full object-cover"
                        />
                        {isSelected && (
                          <span className="absolute right-0.5 bottom-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#2563EB] text-white">
                            <Check className="h-3 w-3" strokeWidth={2.5} />
                          </span>
                        )}
                      </div>
                      <span className="w-full truncate text-center text-xs font-medium text-[#0A1628]">
                        {avatar.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <div className="flex flex-col items-center gap-5 py-2">
              <div className="relative h-28 w-28 overflow-hidden rounded-full border border-[#E2ECFF] bg-[#F8FAFF]">
                {uploadedDataUrl ? (
                  <img
                    src={uploadedDataUrl}
                    alt="Upload preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-[#94A3B8]">
                    <Upload className="h-6 w-6" strokeWidth={1.75} />
                  </div>
                )}
              </div>

              <div className="text-center">
                <p className="text-sm font-medium text-[#0A1628]">
                  PNG, JPEG, or WebP · Square auto-crop
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Resized in your browser to 256×256 before saving. SVG files are not accepted.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
                id="device-avatar-upload"
              />
              <label
                htmlFor="device-avatar-upload"
                className="aroha-btn-secondary cursor-pointer py-2 text-xs"
              >
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{processing ? 'Compressing...' : uploadedDataUrl ? 'Choose another file' : 'Select image file'}</span>
              </label>

              {uploadError && (
                <p role="alert" className="text-center text-xs text-red-700">
                  {uploadError}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECFF] bg-[#F8FAFF] px-6 py-4">
          <button
            type="button"
            onClick={handleRemove}
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#475569] transition hover:text-[#0A1628]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Remove photo</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button type="button" onClick={onClose} className="aroha-btn-secondary py-2 text-xs">
              Cancel
            </button>
            {tab === 'gallery' ? (
              <button
                type="button"
                onClick={handleConfirmGallery}
                disabled={!selectedId}
                className="aroha-btn-primary py-2 text-xs disabled:opacity-50"
              >
                Use selected avatar
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmUpload}
                disabled={!uploadedDataUrl || processing}
                className="aroha-btn-primary py-2 text-xs disabled:opacity-50"
              >
                Use uploaded photo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

AvatarPickerModal.propTypes = {
  open: PropTypes.bool.isRequired,
  currentSelection: PropTypes.shape({
    avatarSource: PropTypes.string,
    avatarId: PropTypes.string,
    avatarUrl: PropTypes.string,
  }),
  onClose: PropTypes.func.isRequired,
  onApply: PropTypes.func.isRequired,
};

export default AvatarPickerModal;
