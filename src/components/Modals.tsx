import React, { useEffect, useRef, useState } from 'react';
import {
  Globe,
  KeyRound,
  Lock,
  Play,
  PlaySquare,
  RefreshCw,
  Target,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORY_MAP, NELLI_AVATAR_URL } from '../data/initialData';
import {
  FeedPost,
  MemoryItem,
  PhotoAttachment,
  PostCategoryId,
  ProgressData,
  Visibility,
  YouTubeAttachment,
} from '../types/universe';
import { CategoryIcon } from './CategoryIcon';
import { extractYouTubeId } from './QuickComposer';
import { SafeImage } from './SafeImage';

/* =========================================================
   0. Admin Mode 4-Digit PIN Modal
   ========================================================= */
interface AdminPinModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: (pin: string) => void;
}

export const AdminPinModal: React.FC<AdminPinModalProps> = ({
  open,
  onClose,
  onVerified,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setPin('');
    setError('');
    setTimeout(() => inputRef.current?.focus(), 40);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const expectedPin = import.meta.env.VITE_ADMIN_PIN || '2026';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() !== expectedPin) {
      setError('Incorrect 4-digit PIN. Please try again.');
      return;
    }
    onVerified(pin.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-container-lowest/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-pin-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-surface-container border border-outline-variant shadow-2xl p-6 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-primary/15 border border-primary/40 flex items-center justify-center text-primary-glow">
              <KeyRound className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 id="admin-pin-title" className="font-headline text-[17px] font-bold text-on-surface">
              Unlock Admin Mode
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PIN prompt"
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-[13px] leading-[19px] text-on-surface-variant">
          Enter your 4-digit Admin PIN to view private entries and unlock creating, editing, and
          deleting posts.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
              if (error) setError('');
            }}
            placeholder="••••"
            aria-label="4-digit Admin PIN"
            className="w-full bg-surface-container-low border border-outline-variant rounded-md px-4 py-2.5 text-center text-[20px] tracking-[0.5em] font-semibold text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary focus:outline-none tabular-nums"
          />

          {error && (
            <p role="alert" className="text-[12px] text-error font-medium">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-outline-variant text-[13px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pin.length < 4}
              className="px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold hover:bg-primary/90 cursor-pointer disabled:opacity-50"
            >
              Unlock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =========================================================
   1. Create New Entry Modal (+ New Entry button)
   ========================================================= */
interface CreateEntryModalProps {
  open: boolean;
  defaultCategory: PostCategoryId;
  onClose: () => void;
  onPublish: (post: Omit<FeedPost, 'id' | 'createdAt' | 'timestampLabel' | 'bookmarked'>) => Promise<void>;
}

export const CreateEntryModal: React.FC<CreateEntryModalProps> = ({
  open,
  defaultCategory,
  onClose,
  onPublish,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<PostCategoryId>(defaultCategory);
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [tagsText, setTagsText] = useState('');
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytChannel, setYtChannel] = useState('');
  const [ytDuration] = useState('15:00');
  const [photos, setPhotos] = useState<PhotoAttachment[]>([]);
  const [enableProgress, setEnableProgress] = useState(false);
  const [progressCompleted, setProgressCompleted] = useState(0);
  const [progressTotal, setProgressTotal] = useState(10);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setCategory(defaultCategory);
    }
  }, [open, defaultCategory]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const detectedYtId = extractYouTubeId(ytUrl.trim());
  const ytThumbnailUrl = detectedYtId
    ? `https://img.youtube.com/vi/${detectedYtId}/hqdefault.jpg`
    : '';

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) => [
            ...prev,
            {
              id: `modal-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              url: reader.result as string,
              alt: file.name.replace(/\.[^/.]+$/, ''),
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle && !cleanBody && photos.length === 0 && !ytUrl.trim()) return;

    const lines = cleanBody
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const isBulletList =
      lines.length >= 2 && lines.every((l) => l.startsWith('- ') || l.startsWith('* '));

    const parsedTags = tagsText
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const youtube: YouTubeAttachment | undefined = ytUrl.trim()
      ? {
          title: ytTitle.trim() || cleanTitle || 'Saved YouTube Video',
          channel: ytChannel.trim() || 'YouTube',
          duration: ytDuration.trim() || '12:00',
          thumbnailUrl: ytThumbnailUrl,
          videoUrl: ytUrl.trim(),
          subtitle: `${ytChannel.trim() || 'YouTube'} • Saved to ${CATEGORY_MAP[category].label}`,
        }
      : undefined;

    const progress: ProgressData | undefined = enableProgress
      ? {
          completed: Math.max(0, Math.min(progressCompleted, Math.max(1, progressTotal))),
          total: Math.max(1, progressTotal),
          unitLabel: 'Completed',
        }
      : undefined;

    setSubmitting(true);
    try {
      await onPublish({
        category,
        visibility,
        title: cleanTitle || youtube?.title || 'New Garden Entry',
        content: isBulletList ? undefined : cleanBody || undefined,
        body: isBulletList ? undefined : cleanBody || undefined,
        bullets: isBulletList ? lines.map((l) => l.replace(/^[-*]\s*/, '')) : undefined,
        progress,
        photos: photos.length > 0 ? photos : undefined,
        youtube,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
      });

      setTitle('');
      setBody('');
      setTagsText('');
      setYtUrl('');
      setYtTitle('');
      setYtChannel('');
      setPhotos([]);
      setEnableProgress(false);
      setProgressCompleted(0);
      setProgressTotal(10);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-container-lowest/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-entry-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-surface-container border border-outline-variant shadow-2xl p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="create-entry-title" className="font-headline text-[18px] font-bold text-on-surface">
            Create New Entry
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-on-surface-variant">Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Learning Celestial Navigation"
              className="w-full bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 text-[14px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
              required
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-on-surface-variant">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PostCategoryId)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
              >
                {(Object.keys(CATEGORY_MAP) as PostCategoryId[]).map((catKey) => (
                  <option key={catKey} value={catKey}>
                    {CATEGORY_MAP[catKey].label}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-on-surface-variant">Visibility</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-md border text-[13px] font-medium cursor-pointer transition-colors ${
                    visibility === 'public'
                      ? 'bg-success/15 border-success/40 text-success'
                      : 'bg-surface-container-low border-outline-variant text-on-surface-variant'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Public</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-md border text-[13px] font-medium cursor-pointer transition-colors ${
                    visibility === 'private'
                      ? 'bg-warning/15 border-warning/40 text-warning'
                      : 'bg-surface-container-low border-outline-variant text-on-surface-variant'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Private</span>
                </button>
              </div>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-on-surface-variant">
              Content (start lines with &quot;- &quot; for bullet takeaways)
            </span>
            <textarea
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write notes, takeaways, or reflections..."
              className="w-full bg-surface-container-low border border-outline-variant rounded-md p-3 text-[14px] leading-[21px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none resize-y"
            />
          </label>

          {/* Optional Image Upload */}
          <div className="p-3 rounded-md bg-surface-container-low/80 border border-outline-variant flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-on-surface-variant">
                Images (Optional)
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high border border-outline-variant text-[12px] text-secondary hover:border-secondary/60 cursor-pointer">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative aspect-[4/3] rounded overflow-hidden border border-outline-variant"
                  >
                    <SafeImage src={photo.url} alt={photo.alt} />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                      aria-label="Remove photo"
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-surface-container-lowest/85 text-on-surface flex items-center justify-center hover:bg-error cursor-pointer"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional YouTube URL */}
          <div className="p-3 rounded-md bg-surface-container-low/80 border border-outline-variant flex flex-col gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-on-surface-variant">
              <PlaySquare className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
              <span>YouTube Link (Optional — auto-generates thumbnail)</span>
            </span>
            <input
              type="url"
              value={ytUrl}
              onChange={(e) => setYtUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
            />
            {ytUrl.trim() && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={ytTitle}
                  onChange={(e) => setYtTitle(e.target.value)}
                  placeholder="Video title..."
                  className="sm:col-span-2 bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[12px] text-on-surface focus:border-primary focus:outline-none"
                />
                <input
                  type="text"
                  value={ytChannel}
                  onChange={(e) => setYtChannel(e.target.value)}
                  placeholder="Channel"
                  className="bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[12px] text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
            )}
            {ytThumbnailUrl && (
              <div className="flex items-center gap-3 p-2 rounded bg-surface-container border border-outline-variant/60">
                <div className="w-24 aspect-video rounded overflow-hidden shrink-0">
                  <SafeImage
                    src={ytThumbnailUrl}
                    alt="YouTube thumbnail preview"
                    fallbackType="video"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-secondary">Thumbnail Ready</p>
                  <p className="text-[11px] text-on-surface-variant truncate">
                    {ytTitle || title || 'Saved YouTube Video'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Optional Progress Tracker */}
          <div className="p-3 rounded-md bg-surface-container-low/80 border border-outline-variant flex flex-col gap-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-on-surface-variant">
                <Target className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                <span>Include Progress Tracker</span>
              </span>
              <input
                type="checkbox"
                checked={enableProgress}
                onChange={(e) => setEnableProgress(e.target.checked)}
                className="rounded border-outline-variant bg-surface-container text-primary focus:ring-primary"
              />
            </label>
            {enableProgress && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="flex flex-col gap-1 text-[12px] text-on-surface-variant">
                  <span>Current Count</span>
                  <input
                    type="number"
                    min={0}
                    max={progressTotal}
                    value={progressCompleted}
                    onChange={(e) => setProgressCompleted(Math.max(0, Number(e.target.value)))}
                    className="bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] text-on-surface-variant">
                  <span>Total Target</span>
                  <input
                    type="number"
                    min={1}
                    value={progressTotal}
                    onChange={(e) => setProgressTotal(Math.max(1, Number(e.target.value)))}
                    className="bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface tabular-nums"
                  />
                </label>
              </div>
            )}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-on-surface-variant">
              Hashtags (Optional)
            </span>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="#Learning #Experiments"
              className="w-full bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
            />
          </label>

          <div className="pt-2 border-t border-outline-variant/60 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-outline-variant text-[13px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold hover:bg-primary/90 cursor-pointer shadow-md shadow-primary/30 disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Publish Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =========================================================
   2. Edit Post Modal
   ========================================================= */
interface EditPostModalProps {
  post: FeedPost | null;
  onClose: () => void;
  onSave: (updated: FeedPost) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const EditPostModal: React.FC<EditPostModalProps> = ({
  post,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<PostCategoryId>('experiments');
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [tagsText, setTagsText] = useState('');
  const [completed, setCompleted] = useState(0);
  const [total, setTotal] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!post) return;
    setTitle(post.title);
    if (post.bullets && post.bullets.length > 0) {
      setBody(post.bullets.map((b) => `- ${b}`).join('\n'));
    } else {
      setBody(post.content ?? post.body ?? '');
    }
    setCategory(post.category);
    setVisibility(post.visibility);
    setTagsText(post.tags ? post.tags.join(' ') : '');
    setCompleted(post.progress?.completed ?? 0);
    setTotal(post.progress?.total ?? 0);
    setConfirmDelete(false);
    setBusy(false);
  }, [post]);

  useEffect(() => {
    if (!post) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [post, onClose]);

  if (!post) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const lines = body
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const isBulletList =
      lines.length >= 2 && lines.every((l) => l.startsWith('- ') || l.startsWith('* '));

    const parsedTags = tagsText
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    setBusy(true);
    try {
      await onSave({
        ...post,
        title: title.trim() || post.title,
        category,
        visibility,
        content: isBulletList ? undefined : body.trim() || undefined,
        body: isBulletList ? undefined : body.trim() || undefined,
        bullets: isBulletList ? lines.map((l) => l.replace(/^[-*]\s*/, '')) : undefined,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
        progress: post.progress
          ? {
              ...post.progress,
              completed: Math.max(0, Math.min(completed, Math.max(1, total))),
              total: Math.max(1, total),
            }
          : undefined,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onDelete(post.id);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-container-lowest/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface-container border border-outline-variant shadow-2xl p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="edit-modal-title" className="font-headline text-[18px] font-bold text-on-surface">
            Edit Entry
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-on-surface-variant">Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 text-[14px] text-on-surface focus:border-primary focus:outline-none"
              required
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-on-surface-variant">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PostCategoryId)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
              >
                {(Object.keys(CATEGORY_MAP) as PostCategoryId[]).map((catKey) => (
                  <option key={catKey} value={catKey}>
                    {CATEGORY_MAP[catKey].label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-on-surface-variant">Visibility</span>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as Visibility)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-on-surface-variant">
              Content (start lines with &quot;- &quot; for bullet takeaways)
            </span>
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-md p-3 text-[14px] leading-[21px] text-on-surface focus:border-primary focus:outline-none resize-y"
            />
          </label>

          {post.progress && (
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-on-surface-variant">Completed</span>
                <input
                  type="number"
                  min={0}
                  max={total}
                  value={completed}
                  onChange={(e) => setCompleted(Number(e.target.value))}
                  className="bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-on-surface-variant">Total</span>
                <input
                  type="number"
                  min={1}
                  value={total}
                  onChange={(e) => setTotal(Math.max(1, Number(e.target.value)))}
                  className="bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 text-[14px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
              </label>
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-on-surface-variant">Tags</span>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="#SciFi #Mindset"
              className="w-full bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
            />
          </label>

          <div className="pt-2 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-2">
            {!confirmDelete ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                className="px-3 py-1.5 rounded-md text-[13px] font-medium text-error hover:bg-error/10 cursor-pointer"
              >
                Delete Entry
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="px-3 py-1.5 rounded-md bg-error text-on-error text-[12px] font-semibold cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Deleting...' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1.5 text-[12px] text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="px-4 py-2 rounded-full border border-outline-variant text-[13px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold hover:bg-primary/90 cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =========================================================
   3. Memory Detail Modal (View Full Post for Archive Memories)
   ========================================================= */
interface MemoryDetailModalProps {
  memory: MemoryItem | null;
  isAdminMode: boolean;
  onClose: () => void;
  onBringToFeed: (memory: MemoryItem) => Promise<void>;
}

export const MemoryDetailModal: React.FC<MemoryDetailModalProps> = ({
  memory,
  isAdminMode,
  onClose,
  onBringToFeed,
}) => {
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!memory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [memory, onClose]);

  if (!memory) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-container-lowest/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="memory-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface-container border border-outline-variant shadow-2xl p-6 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container/70 border border-primary/40 text-on-primary-container text-[11px] font-semibold">
              <CategoryIcon category={memory.category} className="w-3.5 h-3.5" />
              <span>{memory.tag}</span>
            </span>
            <span className="text-[12px] text-on-surface-variant tabular-nums">{memory.age}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <h2
          id="memory-detail-title"
          className="font-headline text-[20px] font-bold text-on-surface"
        >
          {memory.title}
        </h2>

        <p className="font-body text-[15px] leading-[23px] text-on-surface-variant whitespace-pre-line">
          {memory.fullText || memory.excerpt}
        </p>

        <div className="pt-3 border-t border-outline-variant/60 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-outline-variant text-[13px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            Close
          </button>
          {isAdminMode && (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await onBringToFeed(memory);
                  onClose();
                } finally {
                  setSaving(false);
                }
              }}
              className="px-4 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold hover:bg-primary/90 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Resurface to Feed'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* =========================================================
   4. Lightbox Modal
   ========================================================= */
interface LightboxModalProps {
  photo: { photo: PhotoAttachment; postTitle: string } | null;
  onClose: () => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({ photo, onClose }) => {
  useEffect(() => {
    if (!photo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photo, onClose]);

  if (!photo) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-container-lowest/90 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={photo.photo.alt}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl rounded-xl bg-surface-container border border-outline-variant overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant/60">
          <div className="min-w-0">
            <p className="font-title text-[14px] font-semibold text-on-surface truncate">
              {photo.postTitle}
            </p>
            <p className="text-[12px] text-on-surface-variant truncate">{photo.photo.alt}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image viewer"
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="aspect-[4/3] max-h-[75vh] w-full bg-surface-container-lowest">
          <SafeImage
            src={photo.photo.url}
            alt={photo.photo.alt}
            className="w-full h-full object-contain"
          />
        </div>
      </div>
    </div>
  );
};

/* =========================================================
   5. Video Preview Modal
   ========================================================= */
interface VideoPreviewModalProps {
  video: { video: YouTubeAttachment; postTitle: string } | null;
  onClose: () => void;
}

export const VideoPreviewModal: React.FC<VideoPreviewModalProps> = ({ video, onClose }) => {
  useEffect(() => {
    if (!video) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [video, onClose]);

  if (!video) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-container-lowest/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={video.video.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-surface-container border border-outline-variant overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-outline-variant/60">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              YouTube • {video.video.duration}
            </span>
            <h3 className="font-headline text-[16px] font-bold text-on-surface truncate">
              {video.video.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video preview"
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative aspect-video bg-surface-container-lowest">
          <SafeImage
            src={video.video.thumbnailUrl}
            alt={video.video.title}
            fallbackType="video"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/90 via-surface-container-lowest/30 to-transparent flex flex-col items-center justify-end p-6 gap-3 text-center">
            <p className="text-[13px] text-on-surface-variant max-w-md">
              Saved from <span className="text-on-surface font-medium">{video.video.channel}</span>{' '}
              inside &ldquo;{video.postTitle}&rdquo;.
            </p>
            <a
              href={video.video.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-semibold hover:bg-primary/90 shadow-lg shadow-primary/30 transition-colors"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Watch on YouTube</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================
   6. Profile & Saved Summary Modal
   ========================================================= */
interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  totalPosts: number;
  bookmarkCount: number;
  isAdminMode: boolean;
  onShowBookmarked: () => void;
  onRefreshFeed: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  onClose,
  totalPosts,
  bookmarkCount,
  isAdminMode,
  onShowBookmarked,
  onRefreshFeed,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-container-lowest/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Nelli profile"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-surface-container border border-outline-variant shadow-2xl p-6 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-secondary/60 shrink-0">
              <SafeImage
                src={NELLI_AVATAR_URL}
                alt="Nelli"
                fallbackType="person"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="font-headline text-[18px] font-bold text-on-surface">Nelli</h2>
              <p className="text-[13px] text-on-surface-variant">
                Digital Gardener · Curious Generalist
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <p className="text-[14px] leading-[21px] text-on-surface-variant">
          A personal corner of the web for field notes, hands-on skill experiments, media
          reflections, and half-formed sparks worth revisiting.
        </p>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant/70">
            <p className="font-headline text-[18px] font-bold text-on-surface tabular-nums">
              {totalPosts}
            </p>
            <p className="text-[11px] text-on-surface-variant">Active Feed</p>
          </div>
          <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant/70">
            <p className="font-headline text-[18px] font-bold text-secondary tabular-nums">
              {bookmarkCount}
            </p>
            <p className="text-[11px] text-on-surface-variant">Bookmarked</p>
          </div>
          <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant/70">
            <p className="font-headline text-[18px] font-bold text-primary-glow">
              {isAdminMode ? 'Admin' : 'Public'}
            </p>
            <p className="text-[11px] text-on-surface-variant">Mode</p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-outline-variant/60">
          {bookmarkCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onShowBookmarked();
                onClose();
              }}
              className="w-full py-2 px-4 rounded-full bg-primary text-on-primary text-[13px] font-semibold hover:bg-primary/90 cursor-pointer"
            >
              View Bookmarked Entries ({bookmarkCount})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onRefreshFeed();
              onClose();
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-full bg-surface-container-high border border-outline-variant text-[13px] font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sync Feed from Database</span>
          </button>
        </div>
      </div>
    </div>
  );
};
