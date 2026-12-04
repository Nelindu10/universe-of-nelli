import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Globe,
  Lock,
  MessageSquare,
  Minus,
  Pencil,
  Play,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { CATEGORY_MAP, formatPostTimestamp } from '../data/initialData';
import { FeedPost, PhotoAttachment, YouTubeAttachment } from '../types/universe';
import { CategoryIcon } from './CategoryIcon';
import { SafeImage } from './SafeImage';

interface FeedCardProps {
  post: FeedPost;
  isAdminMode: boolean;
  isHighlighted?: boolean;
  onToggleBookmark: (id: string) => void;
  onSetProgress: (id: string, completed: number, total: number) => Promise<void>;
  onEdit: (post: FeedPost) => void;
  onOpenPhoto: (photo: PhotoAttachment, postTitle: string) => void;
  onOpenVideo: (video: YouTubeAttachment, postTitle: string) => void;
  onTagClick: (tag: string) => void;
}

export const FeedCard: React.FC<FeedCardProps> = ({
  post,
  isAdminMode,
  isHighlighted = false,
  onToggleBookmark,
  onSetProgress,
  onEdit,
  onOpenPhoto,
  onOpenVideo,
  onTagClick,
}) => {
  const catMeta = CATEGORY_MAP[post.category] || CATEGORY_MAP.sparks;
  const [editingProgress, setEditingProgress] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [draftCompleted, setDraftCompleted] = useState(post.progress?.completed ?? 0);
  const [draftTotal, setDraftTotal] = useState(post.progress?.total ?? 1);

  useEffect(() => {
    if (post.progress) {
      setDraftCompleted(post.progress.completed);
      setDraftTotal(post.progress.total);
    }
  }, [post.progress]);

  const progressPct = post.progress
    ? Math.round((post.progress.completed / Math.max(1, post.progress.total)) * 100)
    : 0;

  const displayBody = post.content ?? post.body;
  const displayTime = formatPostTimestamp(post.createdAt, post.timestampLabel);

  const handleQuickStep = async (delta: number) => {
    if (!post.progress || savingProgress) return;
    const nextCompleted = Math.max(
      0,
      Math.min(post.progress.total, post.progress.completed + delta)
    );
    setDraftCompleted(nextCompleted);
    setSavingProgress(true);
    try {
      await onSetProgress(post.id, nextCompleted, post.progress.total);
    } finally {
      setSavingProgress(false);
    }
  };

  const handleSaveInlineProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProgress) return;
    const safeTotal = Math.max(1, draftTotal);
    const safeCompleted = Math.max(0, Math.min(draftCompleted, safeTotal));
    setSavingProgress(true);
    try {
      await onSetProgress(post.id, safeCompleted, safeTotal);
      setEditingProgress(false);
    } finally {
      setSavingProgress(false);
    }
  };

  return (
    <article
      id={`feed-post-${post.id}`}
      className={`p-gutter-lg rounded-lg bg-surface-container/80 backdrop-blur-md border transition-all duration-300 flex flex-col gap-gutter-md ${
        isHighlighted
          ? 'border-secondary ring-2 ring-secondary/40 shadow-lg shadow-secondary/15'
          : 'border-outline-variant hover:border-outline'
      }`}
    >
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span
            role="status"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container/70 border border-primary/40 text-on-primary-container"
          >
            <CategoryIcon
              category={post.category}
              className={`w-3.5 h-3.5 ${catMeta.iconAccent}`}
            />
            <span className="font-label text-[11px] leading-[14px] font-semibold tracking-[0.2px]">
              {catMeta.label}
            </span>
          </span>
          <span className="font-label text-[12px] leading-[16px] font-medium tracking-[0.1px] text-on-surface-variant tabular-nums">
            {displayTime}
          </span>
        </div>

        <span
          role="status"
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
            post.visibility === 'public'
              ? 'bg-success/15 border-success/30 text-success'
              : 'bg-warning/15 border-warning/30 text-warning'
          }`}
        >
          {post.visibility === 'public' ? (
            <Globe className="w-3 h-3" aria-hidden="true" />
          ) : (
            <Lock className="w-3 h-3" aria-hidden="true" />
          )}
          <span className="font-label text-[11px] leading-[14px] font-semibold tracking-[0.2px]">
            {post.visibility === 'public' ? 'Public' : 'Private'}
          </span>
        </span>
      </header>

      {/* Body & Bullets */}
      <div className="flex flex-col gap-gutter-sm">
        <h2 className="font-headline text-[18px] leading-[25px] tracking-[-0.2px] font-bold text-on-surface text-balance">
          {post.title}
        </h2>

        {displayBody && (
          <p className="font-body text-[14px] leading-[21px] text-on-surface-variant text-pretty whitespace-pre-line">
            {displayBody}
          </p>
        )}

        {post.bullets && post.bullets.length > 0 && (
          <ul className="flex flex-col gap-1.5 pl-gutter-md list-disc text-on-surface-variant marker:text-secondary">
            {post.bullets.map((item, idx) => (
              <li key={idx} className="font-body text-[14px] leading-[21px] text-pretty">
                {item}
              </li>
            ))}
          </ul>
        )}

        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
            {post.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick(tag)}
                className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-container-high border border-outline-variant text-secondary hover:border-secondary/60 transition-colors cursor-pointer"
              >
                <span className="font-label text-[11px] leading-[14px] font-semibold tracking-[0.2px]">
                  {tag}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Embedded Visual Progress Tracker */}
      {post.progress && (
        <div className="p-gutter-md rounded-md bg-surface-container-low/90 border border-outline-variant/80 flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <TrendingUp className="w-[18px] h-[18px] text-secondary" aria-hidden="true" />
              <span className="font-label text-[14px] leading-[20px] font-semibold text-on-surface tabular-nums">
                {post.progress.completed} / {post.progress.total}{' '}
                {post.progress.unitLabel || 'Completed'} ({progressPct}%)
              </span>
            </div>

            {isAdminMode && (
              <div className="flex items-center gap-1.5">
                {!editingProgress ? (
                  <button
                    type="button"
                    onClick={() => setEditingProgress(true)}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-1 rounded-full bg-surface-container-high border border-outline-variant text-secondary font-label text-[12px] leading-[16px] font-medium hover:border-secondary/60 hover:bg-secondary-container/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-150 cursor-pointer whitespace-nowrap"
                  >
                    <span>+ Update Progress</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingProgress(false)}
                    className="text-[12px] font-medium text-on-surface-variant hover:text-on-surface px-2 py-1 cursor-pointer"
                  >
                    Close
                  </button>
                )}
              </div>
            )}
          </div>

          <div
            className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-secondary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {isAdminMode && editingProgress && (
            <form
              onSubmit={handleSaveInlineProgress}
              className="pt-2 mt-1 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={savingProgress}
                  onClick={() => handleQuickStep(-1)}
                  aria-label="Decrement progress"
                  className="w-7 h-7 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center text-on-surface hover:border-secondary cursor-pointer disabled:opacity-50"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={savingProgress}
                  onClick={() => handleQuickStep(1)}
                  aria-label="Increment progress"
                  className="w-7 h-7 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center text-secondary hover:border-secondary cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-2 text-[12px]">
                <label className="flex items-center gap-1 text-on-surface-variant">
                  <span>Done</span>
                  <input
                    type="number"
                    min={0}
                    max={draftTotal}
                    value={draftCompleted}
                    onChange={(e) => setDraftCompleted(Math.max(0, Number(e.target.value)))}
                    className="w-14 bg-surface-container border border-outline-variant rounded px-2 py-1 text-[12px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <span className="text-on-surface-variant">/</span>
                <label className="flex items-center gap-1 text-on-surface-variant">
                  <span>Target</span>
                  <input
                    type="number"
                    min={1}
                    value={draftTotal}
                    onChange={(e) => setDraftTotal(Math.max(1, Number(e.target.value)))}
                    className="w-14 bg-surface-container border border-outline-variant rounded px-2 py-1 text-[12px] text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  disabled={savingProgress}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-on-primary text-[12px] font-semibold hover:bg-primary/90 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savingProgress ? 'Saving...' : 'Save'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Photo Grid Preview */}
      {post.photos && post.photos.length > 0 && (
        <div
          className={`grid gap-gutter-sm ${
            post.photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {post.photos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => onOpenPhoto(photo, post.title)}
              aria-label={`View full image: ${photo.alt}`}
              className="overflow-hidden rounded-md border border-outline-variant/70 bg-surface-container-low aspect-[4/3] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary group"
            >
              <SafeImage
                src={photo.url}
                alt={photo.alt}
                fallbackType="image"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </button>
          ))}
        </div>
      )}

      {/* Embedded YouTube Video Preview Card */}
      {post.youtube && (
        <button
          type="button"
          onClick={() => onOpenVideo(post.youtube!, post.title)}
          className="group w-full text-left p-gutter-sm rounded-md bg-surface-container-low/90 border border-outline-variant hover:border-primary/60 transition-colors duration-150 flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        >
          <div className="relative w-full sm:w-44 aspect-video rounded-sm overflow-hidden bg-surface-container-high shrink-0">
            <SafeImage
              src={post.youtube.thumbnailUrl}
              alt={`YouTube thumbnail for ${post.youtube.title}`}
              fallbackType="video"
              fallbackLabel={post.youtube.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-surface-container-lowest/35">
              <span className="w-10 h-10 rounded-full bg-primary/90 text-on-primary flex items-center justify-center shadow-lg">
                <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
              </span>
            </span>
          </div>

          <div className="flex flex-col gap-1 py-1 pr-gutter-sm min-w-0">
            <span className="font-label text-[11px] leading-[14px] font-semibold text-secondary uppercase tracking-wider">
              YouTube • {post.youtube.duration}
            </span>
            <h3 className="font-title text-[16px] leading-[22px] tracking-[-0.1px] font-semibold text-on-surface group-hover:text-primary-glow transition-colors">
              {post.youtube.title}
            </h3>
            <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface-variant">
              {post.youtube.subtitle || `${post.youtube.channel} • Saved to ${catMeta.label}`}
            </span>
          </div>
        </button>
      )}

      {/* Footer Actions */}
      <footer className="pt-gutter-sm border-t border-outline-variant/60 flex items-center justify-between">
        <div className="flex items-center gap-gutter-xs">
          {isAdminMode && (
            <button
              type="button"
              onClick={() => onEdit(post)}
              aria-label="Edit post"
              title="Edit"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-150 cursor-pointer"
            >
              <Pencil className="w-[17px] h-[17px]" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleBookmark(post.id)}
            aria-label={post.bookmarked ? 'Remove bookmark' : 'Bookmark or Pin post'}
            aria-pressed={post.bookmarked}
            title={post.bookmarked ? 'Bookmarked' : 'Bookmark / Pin'}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-surface-container-high transition-colors duration-150 cursor-pointer ${
              post.bookmarked
                ? 'text-secondary'
                : 'text-on-surface-variant hover:text-secondary'
            }`}
          >
            <Bookmark
              className={`w-[17px] h-[17px] ${post.bookmarked ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            disabled
            aria-label="Comments coming soon"
            title="Comments coming soon"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-variant opacity-50 cursor-not-allowed"
          >
            <MessageSquare className="w-[17px] h-[17px]" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </article>
  );
};
