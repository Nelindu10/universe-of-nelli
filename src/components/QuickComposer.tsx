import React, { useEffect, useState } from 'react';
import {
  Globe,
  Image as ImageIcon,
  Lock,
  PlaySquare,
  Tag,
  Target,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORY_MAP, NELLI_AVATAR_URL } from '../data/initialData';
import {
  FeedPost,
  PhotoAttachment,
  PostCategoryId,
  ProgressData,
  Visibility,
  YouTubeAttachment,
} from '../types/universe';
import { CategoryIcon } from './CategoryIcon';
import { SafeImage } from './SafeImage';

interface QuickComposerProps {
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  onPublish: (post: Omit<FeedPost, 'id' | 'createdAt' | 'timestampLabel' | 'bookmarked'>) => Promise<void>;
  defaultCategory?: PostCategoryId;
}

type ActiveTool = 'image' | 'youtube' | 'progress' | 'category' | null;

export function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

export const QuickComposer: React.FC<QuickComposerProps> = ({
  inputRef,
  onPublish,
  defaultCategory = 'sparks',
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTool, setActiveTool] = useState<ActiveTool>(null);
  const [submitting, setSubmitting] = useState(false);

  const [category, setCategory] = useState<PostCategoryId>(defaultCategory);
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [tagsInput, setTagsInput] = useState('');

  // Image attachments
  const [photos, setPhotos] = useState<PhotoAttachment[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageAltInput, setImageAltInput] = useState('');

  // YouTube attachment
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytChannel, setYtChannel] = useState('');
  const [ytDuration, setYtDuration] = useState('12:30');
  const [youtube, setYoutube] = useState<YouTubeAttachment | undefined>(undefined);

  // Progress attachment
  const [hasProgress, setHasProgress] = useState(false);
  const [progressCompleted, setProgressCompleted] = useState(0);
  const [progressTotal, setProgressTotal] = useState(10);

  const detectedYtId = extractYouTubeId(ytUrl.trim());
  const autoThumbUrl = detectedYtId
    ? `https://img.youtube.com/vi/${detectedYtId}/hqdefault.jpg`
    : '';

  useEffect(() => {
    setCategory(defaultCategory);
  }, [defaultCategory]);

  const toggleTool = (tool: ActiveTool) => {
    setIsExpanded(true);
    setActiveTool((prev) => (prev === tool ? null : tool));
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setPhotos((prev) => [
      ...prev,
      {
        id: `img-${Date.now()}-${prev.length}`,
        url: trimmed,
        alt: imageAltInput.trim() || 'Attached garden photo',
      },
    ]);
    setImageUrlInput('');
    setImageAltInput('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) => [
            ...prev,
            {
              id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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

  const handleAttachYouTube = () => {
    const trimmedUrl = ytUrl.trim();
    if (!trimmedUrl) return;
    const videoId = extractYouTubeId(trimmedUrl);
    const thumb = videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : '';
    setYoutube({
      title: ytTitle.trim() || 'Saved Video Note',
      channel: ytChannel.trim() || 'YouTube',
      duration: ytDuration.trim() || '10:00',
      thumbnailUrl: thumb,
      videoUrl: trimmedUrl,
      subtitle: `${ytChannel.trim() || 'YouTube'} • Saved to ${CATEGORY_MAP[category].label}`,
    });
    setActiveTool(null);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const cleanBody = body.trim();
    const cleanTitle = title.trim();
    const pendingYoutube =
      youtube ||
      (ytUrl.trim() && detectedYtId
        ? {
            title: ytTitle.trim() || 'Saved Video Note',
            channel: ytChannel.trim() || 'YouTube',
            duration: ytDuration.trim() || '10:00',
            thumbnailUrl: autoThumbUrl,
            videoUrl: ytUrl.trim(),
            subtitle: `${ytChannel.trim() || 'YouTube'} • Saved to ${CATEGORY_MAP[category].label}`,
          }
        : undefined);

    if (!cleanBody && !cleanTitle && photos.length === 0 && !pendingYoutube) {
      inputRef.current?.focus();
      return;
    }

    const lines = cleanBody
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const isBulletList =
      lines.length >= 2 && lines.every((l) => l.startsWith('- ') || l.startsWith('* '));

    const derivedTitle =
      cleanTitle ||
      (lines[0]
        ? lines[0].replace(/^[-*]\s*/, '').slice(0, 64) + (lines[0].length > 64 ? '…' : '')
        : pendingYoutube?.title || 'New Garden Entry');

    const parsedTags = tagsInput
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const progressData: ProgressData | undefined = hasProgress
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
        title: derivedTitle,
        content: isBulletList ? undefined : cleanBody || undefined,
        body: isBulletList ? undefined : cleanBody || undefined,
        bullets: isBulletList ? lines.map((l) => l.replace(/^[-*]\s*/, '')) : undefined,
        progress: progressData,
        photos: photos.length > 0 ? photos : undefined,
        youtube: pendingYoutube,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
      });

      setTitle('');
      setBody('');
      setPhotos([]);
      setYoutube(undefined);
      setYtUrl('');
      setYtTitle('');
      setYtChannel('');
      setHasProgress(false);
      setProgressCompleted(0);
      setProgressTotal(10);
      setTagsInput('');
      setActiveTool(null);
      setIsExpanded(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Quick-Post Composer"
      className="p-gutter-lg rounded-lg bg-surface-container/80 backdrop-blur-md border border-outline-variant shadow-sm"
    >
      <div className="flex items-start gap-gutter-md">
        <div className="w-10 h-10 rounded-full overflow-hidden border border-outline-variant shrink-0">
          <SafeImage
            src={NELLI_AVATAR_URL}
            alt="Nelli"
            fallbackType="person"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-gutter-md">
          {isExpanded && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Entry title..."
                aria-label="Entry title"
                className="flex-1 min-w-[200px] bg-surface-container-low/80 border border-outline-variant/80 rounded-md px-3 py-2 text-[15px] font-semibold text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container/60 border border-primary/40 text-on-primary-container">
                  <CategoryIcon category={category} className="w-3.5 h-3.5" />
                  <span>{CATEGORY_MAP[category].label}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setVisibility((v) => (v === 'public' ? 'private' : 'public'))}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                    visibility === 'public'
                      ? 'bg-success/15 border-success/30 text-success'
                      : 'bg-warning/15 border-warning/30 text-warning'
                  }`}
                >
                  {visibility === 'public' ? (
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{visibility === 'public' ? 'Public' : 'Private'}</span>
                </button>
              </div>
            </div>
          )}

          <textarea
            ref={inputRef}
            rows={isExpanded ? 3 : 2}
            value={body}
            onFocus={() => setIsExpanded(true)}
            onChange={(e) => setBody(e.target.value)}
            aria-label="What did you learn or experiment with today?"
            placeholder="What did you learn or experiment with today?"
            className="w-full bg-surface-container-low/80 border border-outline-variant/80 rounded-md p-gutter-md text-[14px] leading-[21px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none resize-none"
          />

          {/* Attached Photos Preview */}
          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative aspect-[4/3] rounded-md overflow-hidden border border-outline-variant bg-surface-container-low"
                >
                  <SafeImage src={photo.url} alt={photo.alt} />
                  <button
                    type="button"
                    onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                    aria-label="Remove attached photo"
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-surface-container-lowest/85 text-on-surface flex items-center justify-center hover:bg-error hover:text-on-error transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Attached YouTube Preview */}
          {youtube && (
            <div className="p-2.5 rounded-md bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {youtube.thumbnailUrl ? (
                  <div className="w-16 aspect-video rounded overflow-hidden shrink-0 bg-surface-container">
                    <SafeImage
                      src={youtube.thumbnailUrl}
                      alt={youtube.title}
                      fallbackType="video"
                    />
                  </div>
                ) : (
                  <PlaySquare className="w-5 h-5 text-secondary shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-on-surface truncate">
                    {youtube.title}
                  </p>
                  <p className="text-[12px] text-on-surface-variant truncate">
                    {youtube.channel} · {youtube.duration}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setYoutube(undefined)}
                aria-label="Remove YouTube link"
                className="text-on-surface-variant hover:text-error cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Attached Progress Preview */}
          {hasProgress && (
            <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[13px] text-on-surface">
                <Target className="w-4 h-4 text-secondary" aria-hidden="true" />
                <span className="font-medium tabular-nums">
                  Progress Tracker: {progressCompleted} / {progressTotal} Completed (
                  {Math.round((progressCompleted / Math.max(1, progressTotal)) * 100)}%)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setHasProgress(false)}
                aria-label="Remove progress tracker"
                className="text-on-surface-variant hover:text-error cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Contextual Tool Drawers */}
          {activeTool === 'image' && (
            <div className="p-3 rounded-md bg-surface-container-low/95 border border-outline-variant flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-on-surface">Attach Images</span>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high border border-outline-variant text-[12px] text-secondary hover:border-secondary/60 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Or paste image URL..."
                  className="flex-1 bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                />
                <input
                  type="text"
                  value={imageAltInput}
                  onChange={(e) => setImageAltInput(e.target.value)}
                  placeholder="Caption..."
                  className="sm:w-36 bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="px-3 py-1.5 rounded-md bg-primary text-on-primary text-[12px] font-semibold hover:bg-primary/90 cursor-pointer whitespace-nowrap"
                >
                  Add Photo
                </button>
              </div>
            </div>
          )}

          {activeTool === 'youtube' && (
            <div className="p-3 rounded-md bg-surface-container-low/95 border border-outline-variant flex flex-col gap-2.5">
              <span className="text-[12px] font-semibold text-on-surface">
                Attach YouTube Video
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="url"
                  value={ytUrl}
                  onChange={(e) => setYtUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                />
                <input
                  type="text"
                  value={ytTitle}
                  onChange={(e) => setYtTitle(e.target.value)}
                  placeholder="Video title..."
                  className="bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                />
                <input
                  type="text"
                  value={ytChannel}
                  onChange={(e) => setYtChannel(e.target.value)}
                  placeholder="Channel name"
                  className="bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ytDuration}
                    onChange={(e) => setYtDuration(e.target.value)}
                    placeholder="18:42"
                    className="w-24 bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={handleAttachYouTube}
                    className="flex-1 px-3 py-1.5 rounded-md bg-primary text-on-primary text-[12px] font-semibold hover:bg-primary/90 cursor-pointer whitespace-nowrap"
                  >
                    Attach Video
                  </button>
                </div>
              </div>
              {autoThumbUrl && (
                <div className="flex items-center gap-3 p-2 rounded bg-surface-container border border-outline-variant/60">
                  <div className="w-24 aspect-video rounded overflow-hidden shrink-0">
                    <SafeImage
                      src={autoThumbUrl}
                      alt="Auto-detected YouTube thumbnail preview"
                      fallbackType="video"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-secondary">
                      Thumbnail preview detected
                    </p>
                    <p className="text-[11px] text-on-surface-variant truncate">
                      {ytTitle || 'Saved Video Note'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTool === 'progress' && (
            <div className="p-3 rounded-md bg-surface-container-low/95 border border-outline-variant flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-[12px] text-on-surface-variant">
                  <span>Current</span>
                  <input
                    type="number"
                    min={0}
                    max={progressTotal}
                    value={progressCompleted}
                    onChange={(e) => setProgressCompleted(Math.max(0, Number(e.target.value)))}
                    className="w-16 bg-surface-container border border-outline-variant rounded-md px-2 py-1 text-[13px] text-on-surface tabular-nums"
                  />
                </label>
                <span className="text-on-surface-variant">/</span>
                <label className="flex items-center gap-1.5 text-[12px] text-on-surface-variant">
                  <span>Target</span>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={progressTotal}
                    onChange={(e) => setProgressTotal(Math.max(1, Number(e.target.value)))}
                    className="w-16 bg-surface-container border border-outline-variant rounded-md px-2 py-1 text-[13px] text-on-surface tabular-nums"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setHasProgress(true);
                  setActiveTool(null);
                }}
                className="px-3 py-1.5 rounded-md bg-primary text-on-primary text-[12px] font-semibold hover:bg-primary/90 cursor-pointer"
              >
                Add Tracker
              </button>
            </div>
          )}

          {activeTool === 'category' && (
            <div className="p-3 rounded-md bg-surface-container-low/95 border border-outline-variant flex flex-col gap-2.5">
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(CATEGORY_MAP) as PostCategoryId[]).map((catKey) => {
                  const meta = CATEGORY_MAP[catKey];
                  const active = category === catKey;
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => setCategory(catKey)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <CategoryIcon category={catKey} className="w-3.5 h-3.5" />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Tags (e.g. #SciFi #Mindset)"
                  className="flex-1 min-w-[180px] bg-surface-container border border-outline-variant rounded-md px-3 py-1.5 text-[13px] text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setVisibility((v) => (v === 'public' ? 'private' : 'public'))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[12px] font-medium cursor-pointer ${
                    visibility === 'public'
                      ? 'bg-success/15 border-success/30 text-success'
                      : 'bg-warning/15 border-warning/30 text-warning'
                  }`}
                >
                  {visibility === 'public' ? (
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{visibility === 'public' ? 'Public' : 'Private'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => toggleTool('image')}
                title="Attach Image"
                aria-label="Attach Image"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition-colors duration-150 cursor-pointer ${
                  activeTool === 'image' || photos.length > 0
                    ? 'text-secondary bg-surface-container-high'
                    : 'text-on-surface-variant hover:text-secondary hover:bg-surface-container-high'
                }`}
              >
                <ImageIcon className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="hidden sm:inline font-label text-[12px] leading-[16px] font-medium">
                  Image
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleTool('youtube')}
                title="Attach YouTube Link"
                aria-label="Attach YouTube Link"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition-colors duration-150 cursor-pointer ${
                  activeTool === 'youtube' || youtube
                    ? 'text-secondary bg-surface-container-high'
                    : 'text-on-surface-variant hover:text-secondary hover:bg-surface-container-high'
                }`}
              >
                <PlaySquare className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="hidden sm:inline font-label text-[12px] leading-[16px] font-medium">
                  YouTube
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleTool('progress')}
                title="Add Progress Tracker"
                aria-label="Add Progress Tracker"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition-colors duration-150 cursor-pointer ${
                  activeTool === 'progress' || hasProgress
                    ? 'text-secondary bg-surface-container-high'
                    : 'text-on-surface-variant hover:text-secondary hover:bg-surface-container-high'
                }`}
              >
                <Target className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="hidden sm:inline font-label text-[12px] leading-[16px] font-medium">
                  Progress
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleTool('category')}
                title="Select Category Tag"
                aria-label="Select Category Tag"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition-colors duration-150 cursor-pointer ${
                  activeTool === 'category'
                    ? 'text-primary-glow bg-surface-container-high'
                    : 'text-on-surface-variant hover:text-primary-glow hover:bg-surface-container-high'
                }`}
              >
                <Tag className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="hidden sm:inline font-label text-[12px] leading-[16px] font-medium">
                  Category
                </span>
              </button>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center justify-center px-gutter-lg py-2 rounded-full bg-primary text-on-primary font-label text-[14px] leading-[20px] font-semibold shadow-md shadow-primary/30 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-150 cursor-pointer disabled:opacity-60"
            >
              <span>{submitting ? 'Posting...' : 'Post'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
